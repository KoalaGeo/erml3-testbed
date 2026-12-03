import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';

import {
  DEPOSIT_TYPES_CQL, MINERAL_OCCURRENCE_LAYER, MINERAL_OCCURRENCE_VIEW_LAYER, MINE_VIEW_LAYER, WFS_URL, WPS_URL,
} from './config';
import {
  ActivityInfo, ChildOccurrence, CommodityInfo, CompositionInfo, ExplorationInfo, FeatureHit, FeatureInfo, GradeInfo,
  MineInfo, MineLink, MineralOccurrenceInfo, OreEstimateInfo, OreMeasureInfo, Qty, Ref, ResourceTotals,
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

  /**
   * Features of the given types within a lon/lat box (map click). With a layer filter (`mineCql`,
   * `depositCql`), features are found through the ERML-Lite view with that filter, as drawn on the map,
   * and then loaded in full as ERML 3.0 features.
   */
  async identify(typeNames: string[], bbox: [number, number, number, number],
                 options: { mineCql?: string | null; depositCql?: string | null; max?: number } = {}): Promise<FeatureHit[]> {
    const { mineCql, depositCql, max = 10 } = options;
    const [west, south, east, north] = bbox;
    const box = `BBOX(shape, ${west}, ${south}, ${east}, ${north}, 'EPSG:4326')`;
    const results = await Promise.all(typeNames.map(async (t) => {
      const view = t === 'er:Mine' && mineCql ? { layer: MINE_VIEW_LAYER, cql: mineCql, load: (id: string) => this.findMine(id) }
        : t === MINERAL_OCCURRENCE_LAYER && depositCql ? {
          layer: MINERAL_OCCURRENCE_VIEW_LAYER, cql: `${DEPOSIT_TYPES_CQL} AND ${depositCql}`,
          load: (id: string) => this.findMineralOccurrence(id),
        } : null;
      if (view) {
        const ids = await this.viewIdentifiers(view.layer, `${box} AND (${view.cql})`, max);
        const hits = await Promise.all(ids.map(view.load));
        return hits.filter((h): h is FeatureHit => !!h);
      }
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

  /** ERML 3.0 identifiers (specification_uri) of ERML-Lite view records matching an ECQL filter. */
  private async viewIdentifiers(typeName: string, cql: string, max: number): Promise<string[]> {
    const params = new HttpParams({ fromObject: {
      service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: typeName,
      outputFormat: 'application/json', propertyName: 'specification_uri', count: String(max), CQL_FILTER: cql,
    } });
    const { features } = await firstValueFrom(
      this.http.get<{ features: { properties: { specification_uri: string } }[] }>(WFS_URL, { params }));
    return features.map((f) => f.properties.specification_uri);
  }

  /** Commodity labels in an ERML-Lite view (optionally filtered), most frequent first, with feature counts. */
  async commodityCounts(typeName: string, cql?: string): Promise<{ label: string; count: number }[]> {
    const params = new HttpParams({ fromObject: {
      service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: typeName,
      outputFormat: 'application/json', propertyName: 'commodity', ...(cql ? { CQL_FILTER: cql } : {}),
    } });
    const { features } = await firstValueFrom(
      this.http.get<{ features: { properties: { commodity: string | null } }[] }>(WFS_URL, { params }));
    const counts = new Map<string, number>();
    for (const { properties: { commodity } } of features) {
      for (const label of new Set((commodity ?? '').split(', ').filter(Boolean))) {
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
    }
    return [...counts].map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }

  /**
   * Yearly resource / reserve totals from the server (WPS erml:ResourceTotals, Java): the occurrences
   * matching an ECQL filter on erl:MineralOccurrenceView, with all their descendants.
   */
  async resourceTotals(request: { filter: string; commodity?: string; combine: boolean }, signal?: AbortSignal):
      Promise<ResourceTotals> {
    const literal = (name: string, value: string) =>
      `<wps:Input><ows:Identifier>${name}</ows:Identifier><wps:Data><wps:LiteralData>${escapeXml(value)}</wps:LiteralData></wps:Data></wps:Input>`;
    const body = '<wps:Execute service="WPS" version="1.0.0" xmlns:wps="http://www.opengis.net/wps/1.0.0" ' +
      'xmlns:ows="http://www.opengis.net/ows/1.1"><ows:Identifier>erml:ResourceTotals</ows:Identifier><wps:DataInputs>' +
      literal('filter', request.filter) +
      (request.commodity ? literal('commodity', request.commodity) : '') +
      literal('combine', String(request.combine)) + literal('maxParts', '12') +
      '</wps:DataInputs><wps:ResponseForm><wps:RawDataOutput mimeType="application/json">' +
      '<ows:Identifier>result</ows:Identifier></wps:RawDataOutput></wps:ResponseForm></wps:Execute>';
    const call = this.http.post(WPS_URL, body, { responseType: 'text', headers: { 'Content-Type': 'application/xml' } });
    const text = await firstValueFrom(signal ? call.pipe(takeUntil(fromEvent(signal, 'abort'))) : call);
    if (text.trimStart().startsWith('<')) {
      const doc = new DOMParser().parseFromString(text, 'application/xml');
      throw new Error(doc.getElementsByTagNameNS('*', 'ExceptionText')[0]?.textContent?.trim() || 'WPS request failed');
    }
    return JSON.parse(text) as ResourceTotals;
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

  /** Load a full mine by its published identifier. */
  async findMine(identifier: string): Promise<FeatureHit | undefined> {
    const filter = `<fes:Filter xmlns:fes="http://www.opengis.net/fes/2.0" xmlns:gml="${NS.gml}">` +
      '<fes:PropertyIsEqualTo><fes:ValueReference>gml:identifier</fes:ValueReference>' +
      `<fes:Literal>${escapeXml(identifier)}</fes:Literal></fes:PropertyIsEqualTo></fes:Filter>`;
    const [hit] = await this.getFeatures('er:Mine', { FILTER: filter, count: '1' });
    return hit;
  }

  /**
   * erl:MineralOccurrenceView records (EarthResourceML-Lite) for the given ERML occurrence identifiers,
   * keyed by identifier. Unknown identifiers (e.g. GA features outside the harvest) are left out.
   */
  private async occurrenceViews(identifiers: string[], signal?: AbortSignal): Promise<Map<string, OccurrenceView>> {
    const views = new Map<string, OccurrenceView>();
    const unique = [...new Set(identifiers)];
    const batches: Promise<void>[] = [];
    for (let start = 0; start < unique.length; start += 40) {
      const list = unique.slice(start, start + 40).map((id) => `'${id.replaceAll("'", "''")}'`).join(',');
      const params = new HttpParams({ fromObject: {
        service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: 'erl:MineralOccurrenceView',
        srsName: 'EPSG:4326', outputFormat: 'application/json',
        propertyName: 'name,mineralOccurrenceType,mineralOccurrenceType_uri,mineName,mine_uri,specification_uri,shape',
        CQL_FILTER: `specification_uri IN (${list})`,
      } });
      const request = this.http.get<{ features: OccurrenceViewFeature[] }>(WFS_URL, { params });
      batches.push(firstValueFrom(signal ? request.pipe(takeUntil(fromEvent(signal, 'abort'))) : request)
        .then(({ features }) => {
          for (const { properties: p, geometry } of features) {
            views.set(p.specification_uri, {
              identifier: p.specification_uri,
              name: p.name,
              type: p.mineralOccurrenceType || p.mineralOccurrenceType_uri
                ? { title: p.mineralOccurrenceType ?? undefined, href: p.mineralOccurrenceType_uri ?? undefined }
                : undefined,
              mineName: p.mineName ?? undefined,
              mineUri: p.mine_uri ?? undefined,
              lonLat: geometry?.coordinates,
            });
          }
        }));
    }
    await Promise.all(batches);
    return views;
  }

  /**
   * The mine worked on an occurrence and its status. ERML links them only by reference
   * (resourceExtraction -> MiningActivity -> Mine), so this reads the ERML-Lite views:
   * erl:MineralOccurrenceView.mine_uri, then erl:MineView. A zone has no mine of its own and
   * takes its parent deposit's.
   */
  async mineLink(occurrence: MineralOccurrenceInfo): Promise<MineLink | null> {
    if (!occurrence.identifier) return null;
    const candidates = [occurrence.identifier, ...(occurrence.parent?.href ? [occurrence.parent.href] : [])];
    const views = await this.occurrenceViews(candidates);
    const via = candidates.map((id) => views.get(id)).find((view) => view?.mineUri);
    if (!via?.mineUri) return null;
    const params = new HttpParams({ fromObject: {
      service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: MINE_VIEW_LAYER,
      outputFormat: 'application/json', count: '1', propertyName: 'name,status,status_uri,endDate,specification_uri',
      CQL_FILTER: `specification_uri = '${via.mineUri.replaceAll("'", "''")}'`,
    } });
    interface Response {
      features: { properties: { name: string | null; status: string | null; status_uri: string | null; endDate: string | null } }[];
    }
    const { features } = await firstValueFrom(this.http.get<Response>(WFS_URL, { params }));
    const mine = features[0]?.properties;
    return {
      identifier: via.mineUri,
      name: mine?.name ?? via.mineName,
      status: mine?.status || mine?.status_uri
        ? { title: mine.status ?? undefined, href: mine.status_uri ?? undefined } : undefined,
      endDate: mine?.endDate ?? undefined,
      via: via.identifier,
      viaName: via.name,
    };
  }

  /**
   * Collect the occurrence and all its descendants with their estimates, following the er:child
   * links level by level and fetching each level's full features by gml:identifier.
   */
  async occurrenceTree(root: MineralOccurrenceInfo, signal: AbortSignal): Promise<MineralOccurrenceInfo[]> {
    const occurrences = [root];
    const seen = new Set([root.identifier ?? root.gmlId]);
    let level = root.children.filter((id) => !seen.has(id));
    while (level.length) {
      signal.throwIfAborted();
      level.forEach((id) => seen.add(id));
      const batches: Promise<FeatureHit[]>[] = [];
      for (let start = 0; start < level.length; start += 12) {
        const predicates = level.slice(start, start + 12).map((identifier) =>
          '<fes:PropertyIsEqualTo><fes:ValueReference>gml:identifier</fes:ValueReference>' +
          `<fes:Literal>${escapeXml(identifier)}</fes:Literal></fes:PropertyIsEqualTo>`);
        const filter = `<fes:Filter xmlns:fes="http://www.opengis.net/fes/2.0" xmlns:gml="${NS.gml}">` +
          (predicates.length === 1 ? predicates[0] : `<fes:Or>${predicates.join('')}</fes:Or>`) + '</fes:Filter>';
        batches.push(this.getFeatures(MINERAL_OCCURRENCE_LAYER, { FILTER: filter }, signal));
      }
      const next: string[] = [];
      for (const { detail } of (await Promise.all(batches)).flat()) {
        if (detail.kind !== 'MineralOccurrence') continue;
        occurrences.push(detail);
        next.push(...detail.children.filter((id) => !seen.has(id)));
      }
      level = [...new Set(next)];
    }
    return occurrences;
  }

  private readonly childCache = new Map<string, Promise<ChildOccurrence[]>>();

  /** Name, type and location of an occurrence's er:child occurrences, from erl:MineralOccurrenceView. */
  findChildOccurrences(parent: MineralOccurrenceInfo): Promise<ChildOccurrence[]> {
    const key = parent.identifier ?? parent.gmlId;
    const cached = this.childCache.get(key);
    if (cached) return cached;
    const request = this.occurrenceViews(parent.children)
      .then((views) => [...views.values()].map(({ identifier, name, type, lonLat }) => ({ identifier, name, type, lonLat }))
        .sort((a, b) => a.name.localeCompare(b.name)))
      .catch((error) => {
        if (this.childCache.get(key) === request) this.childCache.delete(key);
        throw error;
      });
    this.childCache.set(key, request);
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

  private async getFeatures(typeName: string, extra: Record<string, string>, signal?: AbortSignal): Promise<FeatureHit[]> {
    const params = new HttpParams({ fromObject: {
      service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: typeName, srsName: SRS, ...extra } });
    const request = this.http.get(WFS_URL, { params, responseType: 'text' });
    const xml = await firstValueFrom(signal ? request.pipe(takeUntil(fromEvent(signal, 'abort'))) : request);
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

interface OccurrenceView {
  identifier: string;
  name: string;
  type?: Ref;
  mineName?: string;
  mineUri?: string;
  lonLat?: [number, number];
}

interface OccurrenceViewFeature {
  properties: {
    name: string; mineralOccurrenceType: string | null; mineralOccurrenceType_uri: string | null;
    mineName: string | null; mine_uri: string | null; specification_uri: string;
  };
  geometry: { type: 'Point'; coordinates: [number, number] } | null;
}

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
    children: children(mo, 'er', 'child')
      .map((c) => c.getAttributeNS(NS.xlink, 'href') ?? '').filter((x) => !!x),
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
