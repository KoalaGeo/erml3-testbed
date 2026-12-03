/**
 * Parses ERML 3.0 GML into the view models in models.ts.
 *
 * Input is a WFS 2.0 wfs:FeatureCollection exactly as GeoServer App-Schema writes it; the static
 * snapshot stores one such document per feature (tools/export_static.py). Parsing walks direct
 * children by namespace and local name, so it follows the ERML 3.0 schema structure rather than
 * any one encoder's formatting.
 */
import {
  ActivityInfo, CommodityInfo, CompositionInfo, ExplorationInfo, FeatureInfo, GradeInfo,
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

/** Every er:MineralOccurrence and er:Mine in a GetFeature response, parsed. */
export function parseFeatureCollection(xml: string): FeatureInfo[] {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const parserError = doc.getElementsByTagName('parsererror')[0];
  if (parserError) {
    throw new Error(`Not well-formed XML: ${parserError.textContent?.trim() ?? ''}`);
  }
  const exception = doc.getElementsByTagNameNS('http://www.opengis.net/ows/1.1', 'ExceptionText')[0];
  if (exception) {
    throw new Error(exception.textContent ?? 'WFS exception');
  }
  const features: FeatureInfo[] = [];
  for (const member of children(doc.documentElement, 'wfs', 'member')) {
    const el = member.firstElementChild;
    if (!el) continue;
    const detail = el.localName === 'MineralOccurrence' ? parseMineralOccurrence(el) :
      el.localName === 'Mine' ? parseMine(el) : undefined;
    if (detail) features.push(detail);
  }
  return features;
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

/** gml:pos of a point exported with srsName=EPSG:4283 (GeoServer writes lon lat for this srsName). */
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
