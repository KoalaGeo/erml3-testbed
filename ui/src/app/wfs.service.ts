import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { MINERAL_OCCURRENCE_LAYER, WFS_URL } from './config';
import {
  ActivityInfo, ChildOccurrence, CommodityInfo, CompositionInfo, ExplorationInfo, FeatureHit, FeatureInfo, GradeInfo,
  MineInfo, MineralOccurrenceInfo, OreEstimateInfo, OreMeasureInfo, Qty, Ref,
} from './models';

const NS = {
  wfs: 'http://www.opengis.net/wfs/2.0',
  er: 'http://xmlns.earthresourceml.org/EarthResource/3.0',
  gml: 'http://www.opengis.net/gml/3.2',
  gsmlb: 'http://www.opengis.net/gsml/4.1/GeoSciML-Basic',
  swe: 'http://www.opengis.net/swe/2.0',
  xlink: 'http://www.w3.org/1999/xlink',
  cit: 'http://standards.iso.org/iso/19115/-3/cit/1.0',
  gco: 'http://standards.iso.org/iso/19115/-3/gco/1.0',
  xsi: 'http://www.w3.org/2001/XMLSchema-instance',
} as const;
type Prefix = keyof typeof NS;

/**
 * Output CRS for every request. "EPSG:4283" gives lon/lat axis order in GeoServer's GML, and it is
 * also the only form for which BBOX filters on these App-Schema layers return correct results
 * (see docs/upstream-geotools-appschema-geopkg-bbox.md).
 */
const SRS = 'EPSG:4283';

/** Match the types rendered by the projects and deposits map style. */
function mineralOccurrenceMapPredicate(): string {
  const types = ['project', 'deposit'].map((type) =>
    '<fes:PropertyIsEqualTo><fes:ValueReference>er:type/@xlink:href</fes:ValueReference>' +
    `<fes:Literal>http://resource.geosciml.org/classifier/cgi/mineral-occurrence-type/${type}</fes:Literal>` +
    '</fes:PropertyIsEqualTo>');
  return `<fes:Or>${types.join('')}</fes:Or>`;
}

@Injectable({ providedIn: 'root' })
export class WfsService {
  private readonly http = inject(HttpClient);

  /** Features of the given types within a lon/lat box (map click). */
  async identify(typeNames: string[], bbox: [number, number, number, number], max = 10): Promise<FeatureHit[]> {
    const [west, south, east, north] = bbox;
    const results = await Promise.all(typeNames.map((t) => {
      const spatial: Record<string, string> = t === MINERAL_OCCURRENCE_LAYER ? {
        FILTER: `<fes:Filter xmlns:fes="http://www.opengis.net/fes/2.0" xmlns:gml="${NS.gml}" ` +
          `xmlns:er="${NS.er}" xmlns:gsmlb="${NS.gsmlb}" xmlns:xlink="${NS.xlink}"><fes:And>` +
          `<fes:BBOX><fes:ValueReference>gsmlb:occurrence/gsmlb:MappedFeature/gsmlb:shape</fes:ValueReference><gml:Envelope srsName="${SRS}">` +
          `<gml:lowerCorner>${west} ${south}</gml:lowerCorner><gml:upperCorner>${east} ${north}</gml:upperCorner>` +
          '</gml:Envelope></fes:BBOX>' + mineralOccurrenceMapPredicate() + '</fes:And></fes:Filter>',
      } : { BBOX: `${bbox.join(',')},${SRS}` };
      return this.getFeatures(t, { ...spatial, count: String(max) });
    }));
    return results.flat();
  }

  /** Case-insensitive name search ("contains"). Mines also match any of their er:mineName values. */
  async search(text: string, typeNames: string[], max = 25): Promise<FeatureHit[]> {
    const literal = `*${escapeLike(text.trim())}*`;
    const like = (path: string) =>
      `<fes:PropertyIsLike wildCard="*" singleChar="." escapeChar="!" matchCase="false">` +
      `<fes:ValueReference>${path}</fes:ValueReference><fes:Literal>${escapeXml(literal)}</fes:Literal></fes:PropertyIsLike>`;
    const results = await Promise.all(typeNames.map((t) => {
      const cond = t === 'er:Mine'
        ? `<fes:Or>${like('gml:name')}${like('er:mineName/er:MineName/er:mineName')}</fes:Or>`
        : like('gml:name');
      const filter = `<fes:Filter xmlns:fes="http://www.opengis.net/fes/2.0" xmlns:gml="${NS.gml}" ` +
        `xmlns:er="${NS.er}">${cond}</fes:Filter>`;
      return this.getFeatures(t, { FILTER: filter, count: String(max), sortBy: 'gml:name' });
    }));
    return results.flat();
  }

  /** Load a full occurrence by its published identifier. */
  async findMineralOccurrence(identifier: string): Promise<FeatureHit | undefined> {
    const filter = `<fes:Filter xmlns:fes="http://www.opengis.net/fes/2.0" xmlns:gml="${NS.gml}">` +
      '<fes:PropertyIsEqualTo><fes:ValueReference>gml:identifier</fes:ValueReference>' +
      `<fes:Literal>${escapeXml(identifier)}</fes:Literal></fes:PropertyIsEqualTo></fes:Filter>`;
    const [hit] = await this.getFeatures(MINERAL_OCCURRENCE_LAYER, { FILTER: filter, count: '1' });
    return hit;
  }

  private readonly childCache = new Map<string, Promise<ChildOccurrence[]>>();

  findChildOccurrences(parentIdentifier: string): Promise<ChildOccurrence[]> {
    const cached = this.childCache.get(parentIdentifier);
    if (cached) return cached;

    const params = new HttpParams({ fromObject: {
      service: 'WFS', version: '2.0.0', request: 'GetFeature',
      typeNames: 'er:OccurrenceSummary', srsName: 'EPSG:4326', outputFormat: 'application/json',
      propertyName: 'identifier,name,type_label,type_uri,shape',
      CQL_FILTER: `parent_href = '${parentIdentifier.replaceAll("'", "''")}'`,
    } });
    interface SummaryResponse {
      features: {
        properties: { identifier: string; name: string; type_label: string | null; type_uri: string | null };
        geometry: { type: 'Point'; coordinates: [number, number] } | null;
      }[];
    }
    const request = firstValueFrom(this.http.get<SummaryResponse>(WFS_URL, { params }))
      .then(({ features }) => features.map(({ properties, geometry }) => ({
        identifier: properties.identifier,
        name: properties.name,
        type: properties.type_label || properties.type_uri
          ? { title: properties.type_label ?? undefined, href: properties.type_uri ?? undefined }
          : undefined,
        lonLat: geometry?.coordinates,
      })).sort((a, b) => a.name.localeCompare(b.name)))
      .catch((error) => {
        if (this.childCache.get(parentIdentifier) === request) this.childCache.delete(parentIdentifier);
        throw error;
      });
    this.childCache.set(parentIdentifier, request);
    if (this.childCache.size > 32) {
      const oldest = this.childCache.keys().next();
      if (!oldest.done) this.childCache.delete(oldest.value);
    }
    return request;
  }

  /** WFS GetFeature URL for one feature (for "view GML" links). */
  gmlUrl(typeName: string, gmlId: string): string {
    const p = new HttpParams({ fromObject: {
      service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: typeName, featureId: gmlId } });
    return `${WFS_URL}?${p.toString()}`;
  }

  private async getFeatures(typeName: string, extra: Record<string, string>): Promise<FeatureHit[]> {
    const params = new HttpParams({ fromObject: {
      service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: typeName, srsName: SRS, ...extra } });
    const xml = await firstValueFrom(this.http.get(WFS_URL, { params, responseType: 'text' }));
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const exception = doc.getElementsByTagNameNS('http://www.opengis.net/ows/1.1', 'ExceptionText')[0];
    if (exception) {
      throw new Error(exception.textContent ?? 'WFS exception');
    }
    const hits: FeatureHit[] = [];
    for (const member of children(doc.documentElement, 'wfs', 'member')) {
      const el = member.firstElementChild;
      if (!el) continue;
      const detail: FeatureInfo | undefined =
        el.localName === 'MineralOccurrence' ? parseMineralOccurrence(el) :
        el.localName === 'Mine' ? parseMine(el) : undefined;
      if (detail) {
        hits.push({ typeName, gmlId: detail.gmlId, name: detail.name, lonLat: detail.lonLat, detail });
      }
    }
    return hits;
  }
}

// ---------------------------------------------------------------- XML helpers

function children(el: Element | null | undefined, p: Prefix, local: string): Element[] {
  if (!el) return [];
  return Array.from(el.children).filter((c) => c.namespaceURI === NS[p] && c.localName === local);
}

function child(el: Element | null | undefined, p: Prefix, local: string): Element | undefined {
  return children(el, p, local)[0];
}

/** Follows a path of direct children, e.g. path(el, 'er:status', 'er:MineStatus'). */
function path(el: Element | null | undefined, ...steps: string[]): Element | undefined {
  let cur: Element | undefined = el ?? undefined;
  for (const step of steps) {
    const [p, local] = step.split(':') as [Prefix, string];
    cur = child(cur, p, local);
    if (!cur) return undefined;
  }
  return cur;
}

function all(el: Element | null | undefined, ...steps: string[]): Element[] {
  if (!el || steps.length === 0) return el ? [el] : [];
  const [p, local] = steps[0].split(':') as [Prefix, string];
  return children(el, p, local).flatMap((c) => all(c, ...steps.slice(1)));
}

function txt(el: Element | null | undefined): string | undefined {
  const t = el?.textContent?.trim();
  return t ? t : undefined;
}

function isNil(el: Element | undefined): boolean {
  return el?.getAttributeNS(NS.xsi, 'nil') === 'true';
}

function ref(el: Element | undefined): Ref | undefined {
  if (!el || isNil(el)) return undefined;
  const href = el.getAttributeNS(NS.xlink, 'href') ?? undefined;
  const title = el.getAttributeNS(NS.xlink, 'title') ?? undefined;
  return href || title ? { href: href || undefined, title: title || undefined } : undefined;
}

function qty(el: Element | undefined): Qty | undefined {
  const q = path(el, 'swe:Quantity');
  const v = txt(path(q, 'swe:value'));
  if (v === undefined) return undefined;
  return { value: Number(v), uom: path(q, 'swe:uom')?.getAttribute('code') ?? undefined };
}

function categoryLabel(el: Element | undefined): string | undefined {
  const c = path(el, 'swe:Category');
  return txt(path(c, 'swe:label')) ?? txt(path(c, 'swe:identifier'));
}

/** gml:pos of a point requested in EPSG:4283 (GeoServer writes lon lat for this srsName). */
function lonLat(pointParent: Element | undefined): [number, number] | undefined {
  const pos = txt(path(pointParent, 'gml:Point', 'gml:pos'));
  if (!pos) return undefined;
  const [x, y] = pos.split(/\s+/).map(Number);
  return [x, y];
}

function period(el: Element | undefined): { begin?: string; end?: string } {
  const tp = path(el, 'gml:TimePeriod');
  return { begin: txt(path(tp, 'gml:beginPosition')), end: txt(path(tp, 'gml:endPosition')) };
}

function gmlId(el: Element): string {
  return el.getAttributeNS(NS.gml, 'id') ?? '';
}

// ---------------------------------------------------------------- feature parsers

function parseMineralOccurrence(mo: Element): MineralOccurrenceInfo {
  const commodities: CommodityInfo[] = all(mo, 'er:commodityDescription', 'er:Commodity').map((c) => {
    const r = ref(path(c, 'er:commodity'));
    const rank = txt(path(c, 'er:commodityRank'));
    return { gmlId: gmlId(c), label: r?.title ?? r?.href ?? '?', uri: r?.href, rank: rank ? Number(rank) : undefined };
  }).sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
  const commodityById = new Map(commodities.map((c) => [c.gmlId, c.label]));
  const grade = (cm: Element): GradeInfo => {
    const href = path(cm, 'er:commodityOfInterest')?.getAttributeNS(NS.xlink, 'href') ?? '';
    return {
      commodity: commodityById.get(href.replace(/^#/, '')) ?? href,
      grade: qty(path(cm, 'er:grade')),
      amount: qty(path(cm, 'er:commodityAmount')),
    };
  };

  const estimates: OreEstimateInfo[] = all(mo, 'er:oreEstimate', 'er:OreMeasureObservation').map((o) => ({
    date: txt(path(o, 'er:date', 'gml:TimeInstant', 'gml:timePosition')),
    method: ref(path(o, 'er:classificationMethod')),
    source: txt(path(o, 'er:sourceReference', 'cit:CI_Citation', 'cit:title', 'gco:CharacterString')),
    measures: children(o, 'er', 'oreAmount').flatMap((a) => Array.from(a.children)).map((m): OreMeasureInfo => ({
      kind: m.localName,
      category: ref(path(m, 'er:category')),
      ore: qty(path(m, 'er:ore')),
      includesReserves: txt(path(m, 'er:includesReserves')) === undefined
        ? undefined : txt(path(m, 'er:includesReserves')) === 'true',
      grades: all(m, 'er:measureDetails', 'er:CommodityMeasure').map(grade),
    })),
  })).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));

  const composition: CompositionInfo[] = all(mo, 'er:composition', 'er:EarthResourceMaterial').map((m) => {
    const range = path(m, 'er:proportion', 'swe:QuantityRange');
    const values = txt(path(range, 'swe:value'));
    const unit = path(range, 'swe:uom')?.getAttribute('code') ?? '';
    return {
      role: ref(path(m, 'er:earthResourceMaterialRole')),
      lithology: ref(path(m, 'er:material', 'gsmlb:RockMaterial', 'gsmlb:lithology')),
      proportion: values ? `${values.split(/\s+/).join('–')} ${unit}`.trim() : undefined,
    };
  });

  const exploration: ExplorationInfo[] = all(mo, 'er:explorationHistory', 'er:ExplorationActivity').map((e) => ({
    type: ref(path(e, 'er:activityType')),
    ...period(path(e, 'er:activityDuration')),
    result: ref(path(e, 'er:explorationResult')),
  }));

  const mf = path(mo, 'gsmlb:occurrence', 'gsmlb:MappedFeature');
  return {
    kind: 'MineralOccurrence',
    gmlId: gmlId(mo),
    identifier: txt(path(mo, 'gml:identifier')),
    name: txt(path(mo, 'gml:name')) ?? gmlId(mo),
    lonLat: lonLat(path(mf, 'gsmlb:shape')),
    type: ref(path(mo, 'er:type')),
    depositModel: ref(path(mo, 'er:classification', 'er:MineralDepositModel', 'er:mineralDepositType')),
    observationMethod: categoryLabel(path(mf, 'gsmlb:observationMethod')),
    positionalAccuracy: qty(path(mf, 'gsmlb:positionalAccuracy')),
    expression: children(mo, 'er', 'expression').map(categoryLabel).filter((x): x is string => !!x),
    form: children(mo, 'er', 'form').map(categoryLabel).filter((x): x is string => !!x),
    shape: children(mo, 'er', 'shape').map(categoryLabel).filter((x): x is string => !!x),
    parent: ref(path(mo, 'er:parent')),
    citations: all(mo, 'er:sourceReference', 'cit:CI_Citation', 'cit:title', 'gco:CharacterString')
      .map(txt).filter((x): x is string => !!x),
    commodities,
    estimates,
    composition,
    exploration,
    resourceExtraction: children(mo, 'er', 'resourceExtraction')
      .map((e) => e.getAttributeNS(NS.xlink, 'href') ?? '').filter((x) => !!x),
  };
}

function parseMine(mine: Element): MineInfo {
  const occ = path(mine, 'er:occurrence', 'er:MiningFeatureOccurrence');
  const activities: ActivityInfo[] = all(mine, 'er:relatedActivity', 'er:MiningActivity').map((a) => ({
    identifier: txt(path(a, 'gml:identifier')),
    ...period(path(a, 'er:activityDuration')),
    miningType: ref(path(a, 'er:miningType')),
    oreProcessed: qty(path(a, 'er:oreProcessed')),
    products: all(a, 'er:producedMaterial', 'er:Product').map((p) => ({
      product: ref(path(p, 'er:product')),
      production: qty(path(p, 'er:production')),
      grades: all(p, 'er:productMeasure', 'er:ProductCommodityMeasure').map((m) => {
        const src = ref(path(m, 'er:sourceCommodity'));
        return { commodity: src?.title ?? lastSegment(src?.href) ?? '?', grade: qty(path(m, 'er:grade')) };
      }),
    })),
    waste: all(a, 'er:producedWaste', 'er:MiningWaste').map((w) => ({
      type: ref(path(w, 'er:wasteType')),
      storage: ref(path(w, 'er:storageType')),
      impact: ref(path(w, 'er:environmentalImpact')),
    })),
  }));
  return {
    kind: 'Mine',
    gmlId: gmlId(mine),
    identifier: txt(path(mine, 'gml:identifier')),
    name: txt(path(mine, 'gml:name')) ?? gmlId(mine),
    lonLat: lonLat(path(occ, 'er:shape')),
    names: all(mine, 'er:mineName', 'er:MineName').map((n) => ({
      name: txt(path(n, 'er:mineName')) ?? '',
      preferred: txt(path(n, 'er:isPreferred')) === 'true',
    })),
    statuses: all(mine, 'er:status', 'er:MineStatus').map((s) => ({
      status: ref(path(s, 'er:status')),
      startDate: txt(path(s, 'er:startDate', 'gml:TimeInstant', 'gml:timePosition')),
      endDate: txt(path(s, 'er:endDate', 'gml:TimeInstant', 'gml:timePosition')),
    })),
    relatedMines: children(mine, 'er', 'relatedMine').map(ref).filter((r): r is Ref => !!r),
    activities,
    observationMethod: categoryLabel(path(occ, 'er:observationMethod')),
    positionalAccuracy: qty(path(occ, 'er:positionalAccuracy')),
  };
}

function lastSegment(href?: string): string | undefined {
  return href?.split('/').filter(Boolean).pop();
}

function escapeLike(s: string): string {
  return s.replace(/[!*.]/g, (c) => `!${c}`);
}

function escapeXml(s: string): string {
  return s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]!));
}
