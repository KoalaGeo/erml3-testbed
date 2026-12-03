/**
 * App configuration: the static snapshot location, the overlay layers, and their symbology.
 *
 * The symbology is a port of the GeoServer SLDs in geoserver_data/styles/. Each class lists the
 * last path segment ("slug") of the CGI vocabulary URIs it covers; the export writes those slugs
 * into the GeoJSON (see docs/2-specification/static-snapshot.md). Keep the two in step.
 */

/** Snapshot written by tools/export_static.py, relative to the page's <base href>. */
export const DATA_PATH = 'data/';
/** Self-hosted glyphs for MapLibre labels (ui/public/fonts), relative to <base href>. */
export const GLYPHS_PATH = 'fonts/{fontstack}/{range}.pbf';
export const LABEL_FONT = 'noto-sans-medium';
/** MapLibre's web worker, copied from node_modules into the build (angular.json assets). */
export const MAPLIBRE_WORKER_PATH = 'maplibre/maplibre-gl-worker.mjs';

export const MINERAL_OCCURRENCE = 'er:MineralOccurrence';
export const MINE = 'er:Mine';
export const MINING_ACTIVITY = 'er:MiningActivity';
export type TypeName = typeof MINERAL_OCCURRENCE | typeof MINE | typeof MINING_ACTIVITY;

/** One symbol class in a legend, matched on vocabulary slugs. */
export interface SymbolClass {
  key: string;
  title: string;
  /** slugs matched; empty for the fallback ("else") class */
  values: string[];
  fill: string;
  stroke: string;
  /** symbol size in CSS pixels (SLD <Size>) */
  size: number;
}

/** er:MineralOccurrence by first commodity (erml_mineraloccurrence_first_commodity.sld). */
export const COMMODITY_CLASSES: SymbolClass[] = [
  { key: 'gold', title: 'Gold', values: ['gold'], fill: '#E6B800', stroke: '#5C4A00', size: 10 },
  { key: 'copper', title: 'Copper', values: ['copper'], fill: '#E8731A', stroke: '#5A2A05', size: 10 },
  { key: 'iron', title: 'Iron / iron ore', values: ['iron', 'iron-ore'], fill: '#C62828', stroke: '#4A0E0E', size: 10 },
  { key: 'silver', title: 'Silver', values: ['silver'], fill: '#B8BCC2', stroke: '#3D4148', size: 10 },
  { key: 'nickel', title: 'Nickel', values: ['nickel'], fill: '#2E8B57', stroke: '#0F3320', size: 10 },
  { key: 'cobalt', title: 'Cobalt', values: ['cobalt'], fill: '#1F4FB4', stroke: '#0A1A3D', size: 10 },
  { key: 'lead-zinc', title: 'Lead / zinc', values: ['lead', 'zinc'], fill: '#5B8DB8', stroke: '#1C3348', size: 10 },
  { key: 'uranium', title: 'Uranium', values: ['uranium'], fill: '#9ACD32', stroke: '#34460F', size: 10 },
  { key: 'manganese', title: 'Manganese', values: ['manganese', 'manganese-ore'], fill: '#7E57C2', stroke: '#2B1A4A', size: 10 },
  { key: 'other', title: 'Other commodity', values: [], fill: '#6B6B6B', stroke: '#1E1E1E', size: 8 },
];

/** er:Mine by most recent er:MineStatus (erml_mine_status.sld). */
export const MINE_STATUS_CLASSES: SymbolClass[] = [
  { key: 'operating', title: 'Operating', values: ['operating', 'operating-continuously', 'operating-intermittently'], fill: '#2E9E44', stroke: '#0E3A17', size: 16 },
  { key: 'development', title: 'Under development / construction', values: ['under-development', 'construction'], fill: '#9CCC65', stroke: '#33461F', size: 16 },
  { key: 'feasibility', title: 'Feasibility / pending approval', values: ['feasibility', 'pending-approval'], fill: '#3B82F6', stroke: '#102A55', size: 16 },
  { key: 'care-and-maintenance', title: 'Care and maintenance / not operating', values: ['care-and-maintenance', 'not-operating', 'retention'], fill: '#F59E0B', stroke: '#5A3A04', size: 16 },
  { key: 'closed', title: 'Closed / abandoned', values: ['closed', 'abandoned'], fill: '#D7263D', stroke: '#4D0A13', size: 16 },
  { key: 'historic', title: 'Historic', values: ['historic'], fill: '#8D6E63', stroke: '#2E211C', size: 15 },
  { key: 'other', title: 'Other / unknown status', values: [], fill: '#9E9E9E', stroke: '#2A2A2A', size: 14 },
];

/** er:MiningActivity: GeoServer's default point style (red 6 px square). */
export const MINING_ACTIVITY_CLASSES: SymbolClass[] = [
  { key: 'activity', title: 'Mining activity', values: [], fill: '#FF0000', stroke: '#FF0000', size: 6 },
];

/** er:type values drawn when "projects and deposits only" is on (erml_mineraloccurrence_projects_deposits.sld). */
export const PROJECT_AND_DEPOSIT_TYPES = ['project', 'deposit'];

export interface LayerDef {
  typeName: TypeName;
  title: string;
  /** property the symbology classifies on */
  classifyBy: 'commodity' | 'status' | null;
  classes: SymbolClass[];
  shape: 'circle' | 'square';
  /** queried on map click and offered in search */
  queryable: boolean;
  visible: boolean;
  opacity: number;
}

/** Draw order is bottom to top. */
export const OVERLAY_LAYERS: LayerDef[] = [
  { typeName: MINING_ACTIVITY, title: 'Mining activities', classifyBy: null, classes: MINING_ACTIVITY_CLASSES, shape: 'square', queryable: false, visible: false, opacity: 1 },
  { typeName: MINE, title: 'Mines (by most recent status)', classifyBy: 'status', classes: MINE_STATUS_CLASSES, shape: 'square', queryable: true, visible: true, opacity: 1 },
  { typeName: MINERAL_OCCURRENCE, title: 'Mineral occurrences (by first commodity)', classifyBy: 'commodity', classes: COMMODITY_CLASSES, shape: 'circle', queryable: true, visible: true, opacity: 1 },
];

export const TYPE_LABELS: Record<TypeName, string> = {
  [MINERAL_OCCURRENCE]: 'Mineral occurrence',
  [MINE]: 'Mine',
  [MINING_ACTIVITY]: 'Mining activity',
};

export const BASEMAP = {
  tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
  maxzoom: 19,
  attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
};

/** Initial view: Australia, lon/lat [west, south, east, north]. */
export const INITIAL_BOUNDS: [number, number, number, number] = [112, -44, 154, -9];

/** Click tolerance in screen pixels when identifying features. */
export const CLICK_TOLERANCE_PX = 6;

/** Brand colours used on the map (match --cgi-* in styles.scss). */
export const CGI_PURPLE = '#5b1eb3';
export const CGI_DEEP = '#35115f';
