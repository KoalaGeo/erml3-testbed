/** GeoServer is reached through the dev-server proxy (proxy.conf.json) at the same origin. */
export const GEOSERVER = '/geoserver';
export const WMS_URL = `${GEOSERVER}/wms`;
export const WFS_URL = `${GEOSERVER}/ows`;

export const MINERAL_OCCURRENCE_LAYER = 'er:MineralOccurrence';

export interface LayerDef {
  /** WMS layer / WFS feature type name */
  name: string;
  title: string;
  /** queried on map click and offered in search */
  queryable: boolean;
  visible: boolean;
  opacity: number;
}

export const OVERLAY_LAYERS: LayerDef[] = [
  { name: MINERAL_OCCURRENCE_LAYER, title: 'Mineral occurrences (by first commodity)', queryable: true, visible: true, opacity: 1 },
  { name: 'er:Mine', title: 'Mines (by most recent status)', queryable: true, visible: true, opacity: 1 },
  { name: 'er:MiningActivity', title: 'Mining activities', queryable: false, visible: false, opacity: 1 },
];

/** Initial view: Australia, lon/lat. */
export const INITIAL_EXTENT_LONLAT: [number, number, number, number] = [112, -44, 154, -9];

/** Click tolerance in screen pixels when identifying features. */
export const CLICK_TOLERANCE_PX = 6;
