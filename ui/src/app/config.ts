/** GeoServer is reached through the dev-server proxy (proxy.conf.json) at the same origin. */
export const GEOSERVER = '/geoserver';
export const WMS_URL = `${GEOSERVER}/wms`;
export const WFS_URL = `${GEOSERVER}/ows`;
export const WPS_URL = `${GEOSERVER}/wps`;

export const MINERAL_OCCURRENCE_LAYER = 'er:MineralOccurrence';
export const MINE_VIEW_LAYER = 'erl:MineView';
export const MINERAL_OCCURRENCE_VIEW_LAYER = 'erl:MineralOccurrenceView';

export interface LayerDef {
  /** WMS layer / WFS feature type name */
  name: string;
  title: string;
  /** queried on map click and offered in search */
  queryable: boolean;
  visible: boolean;
  opacity: number;
  /** WMS layer drawn for it, when not the feature type itself (e.g. a flat ERML-Lite view that can be filtered) */
  wmsLayer?: string;
  /** WMS style (default: the layer's own) */
  wmsStyle?: string;
}

export const OVERLAY_LAYERS: LayerDef[] = [
  // Both overlays are drawn from the flat ERML-Lite views so their filters can be applied with CQL;
  // clicks still open the full ERML 3.0 feature.
  { name: MINERAL_OCCURRENCE_LAYER, title: 'Mineral deposits and projects', queryable: true, visible: true, opacity: 1,
    wmsLayer: MINERAL_OCCURRENCE_VIEW_LAYER, wmsStyle: 'erl_mineraloccurrenceview_projects_deposits' },
  { name: 'er:Mine', title: 'Mines', queryable: true, visible: false, opacity: 1, wmsLayer: MINE_VIEW_LAYER },
];

const MINE_STATUS = 'http://resource.geosciml.org/classifier/cgi/mine-status/';

/** Mine status classes, as in the erl_mineview_status legend. `uris: null` is everything else. */
export const MINE_STATUS_CLASSES: { key: string; label: string; uris: string[] | null }[] = [
  { key: 'operating', label: 'Operating',
    uris: ['operating', 'operating-continuously', 'operating-intermittently'].map((s) => MINE_STATUS + s) },
  { key: 'development', label: 'Under development / construction',
    uris: ['under-development', 'construction'].map((s) => MINE_STATUS + s) },
  { key: 'feasibility', label: 'Feasibility / pending approval',
    uris: ['feasibility', 'pending-approval'].map((s) => MINE_STATUS + s) },
  { key: 'care', label: 'Care and maintenance / not operating',
    uris: ['care-and-maintenance', 'not-operating', 'retention'].map((s) => MINE_STATUS + s) },
  { key: 'closed', label: 'Closed / abandoned', uris: ['closed', 'abandoned'].map((s) => MINE_STATUS + s) },
  { key: 'historic', label: 'Historic', uris: [MINE_STATUS + 'historic'] },
  { key: 'other', label: 'Other / unknown', uris: null },
];

/** ISO date (YYYY-MM-DD) of today, local time. */
export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * The end date of a status GA reports as operating, when that date has passed. GA publishes one status
 * per mine, and its end date (mapped to the er:MineStatus period) can predate today, so either the
 * status or the date is out of date.
 */
export function staleOperatingEnd(statusUri: string | undefined, endDate: string | undefined): string | null {
  const operating = MINE_STATUS_CLASSES.find((c) => c.key === 'operating')?.uris ?? [];
  return statusUri && operating.includes(statusUri) && endDate && endDate.slice(0, 10) < today() ? endDate : null;
}

export interface CommodityFilter {
  /** commodity label ('' = any commodity) */
  commodity: string;
  /** 'main': the feature's representative (top-ranked) commodity; 'any': anywhere in its commodity list */
  commodityMatch: 'main' | 'any';
}

export interface MineFilter extends CommodityFilter {
  /** MINE_STATUS_CLASSES keys to show */
  statuses: string[];
}

/** Deposits layer filter: commodity, and the status of the mine working the deposit. */
export interface DepositFilter extends CommodityFilter {
  /** MINE_STATUS_CLASSES keys, plus NO_MINE for deposits no mine works */
  statuses: string[];
}

export const NO_MINE = 'no-mine';

export const NO_COMMODITY_FILTER: CommodityFilter = { commodity: '', commodityMatch: 'main' };

export const NO_DEPOSIT_FILTER: DepositFilter = {
  ...NO_COMMODITY_FILTER, statuses: [...MINE_STATUS_CLASSES.map((c) => c.key), NO_MINE],
};

export const NO_MINE_FILTER: MineFilter = { ...NO_COMMODITY_FILTER, statuses: MINE_STATUS_CLASSES.map((c) => c.key) };

const MO_TYPE = 'http://resource.geosciml.org/classifier/cgi/mineral-occurrence-type/';

/** Occurrence types drawn by the deposits layer (as in its style). */
export const DEPOSIT_TYPES_CQL = `mineralOccurrenceType_uri IN ('${MO_TYPE}deposit','${MO_TYPE}project')`;

const quote = (s: string) => `'${s.replaceAll("'", "''")}'`;

/**
 * ECQL on an ERML-Lite view's commodity column, or null for any commodity. The column lists labels
 * in GA rank order ("gold, silver, copper"), so the first one is the representative commodity.
 */
export function commodityFilterCql(f: CommodityFilter): string | null {
  if (!f.commodity) return null;
  const c = f.commodity;
  const terms = [`commodity = ${quote(c)}`, `commodity LIKE ${quote(c + ', %')}`];
  if (f.commodityMatch === 'any') {
    terms.push(`commodity LIKE ${quote('%, ' + c)}`, `commodity LIKE ${quote('%, ' + c + ', %')}`);
  }
  return `(${terms.join(' OR ')})`;
}

/**
 * ECQL selecting the given MINE_STATUS_CLASSES keys on a status URI column, or null when all are
 * selected. With `mineColumn` (occurrences), NO_MINE selects rows with no mine and the other classes
 * only rows with one.
 */
function statusCql(statuses: string[], column: string, mineColumn?: string): string | null {
  const all = MINE_STATUS_CLASSES.length + (mineColumn ? 1 : 0);
  if (statuses.length >= all) return null;
  if (statuses.length === 0) return 'EXCLUDE';
  const known = MINE_STATUS_CLASSES.flatMap((c) => c.uris ?? []);
  const terms = MINE_STATUS_CLASSES.filter((c) => statuses.includes(c.key)).map((c) => c.uris
    ? `${column} IN (${c.uris.map(quote).join(',')})`
    : `(${mineColumn ? `${mineColumn} IS NOT NULL AND ` : ''}(${column} IS NULL OR ${column} NOT IN (${known.map(quote).join(',')})))`);
  if (mineColumn && statuses.includes(NO_MINE)) terms.push(`${mineColumn} IS NULL`);
  return terms.length === 1 ? terms[0] : `(${terms.join(' OR ')})`;
}

const and = (...parts: (string | null)[]) => parts.filter((p) => p !== null).join(' AND ') || null;

/** ECQL for erl:MineView matching the filter, or null when it lets every mine through. */
export function mineFilterCql(f: MineFilter): string | null {
  return and(statusCql(f.statuses, 'status_uri'), commodityFilterCql(f));
}

/** ECQL for erl:MineralOccurrenceView matching the deposits filter, or null when it lets everything through. */
export function depositFilterCql(f: DepositFilter): string | null {
  return and(statusCql(f.statuses, 'mineStatus_uri', 'mine_uri'), commodityFilterCql(f));
}

/** Initial view: Australia, lon/lat. */
export const INITIAL_EXTENT_LONLAT: [number, number, number, number] = [112, -44, 154, -9];

/** Click tolerance in screen pixels when identifying features. */
export const CLICK_TOLERANCE_PX = 6;
