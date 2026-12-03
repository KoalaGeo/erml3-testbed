import type {
  CircleLayerSpecification, ExpressionSpecification, FilterSpecification, GeoJSONSourceSpecification, LayerSpecification,
  StyleSpecification, SymbolLayerSpecification,
} from 'maplibre-gl';

import {
  BASEMAP, CGI_DEEP, CGI_PURPLE, GLYPHS_PATH, LABEL_FONT, LayerDef, OVERLAY_LAYERS, PROJECT_AND_DEPOSIT_TYPES,
  SymbolClass,
} from './config';

/** Layer and source ids that are not ERML feature types (those use the type name, e.g. "er:Mine"). */
export const BASEMAP_ID = 'basemap';
export const CHILDREN_ID = 'children';
export const CHILD_LABELS_ID = 'children-labels';
export const SELECTION_ID = 'selection';

function empty(): GeoJSONSourceSpecification {
  return { type: 'geojson', data: { type: 'FeatureCollection', features: [] } };
}

/** Images are drawn at 2x so squares stay crisp on high-density screens. */
export const IMAGE_PIXEL_RATIO = 2;

export function imageId(layer: LayerDef, cls: SymbolClass): string {
  return `${layer.typeName}/${cls.key}`;
}

/**
 * MapLibre `match` on a slug property: the SLD rules as one expression.
 * Classes without values are the fallback (SLD <ElseFilter/>).
 */
export function classify<T extends string | number>(
  property: string, classes: SymbolClass[], pick: (cls: SymbolClass) => T,
): ExpressionSpecification | T {
  const fallback = classes.find((cls) => cls.values.length === 0) ?? classes[classes.length - 1];
  const cases = classes.filter((cls) => cls.values.length).flatMap((cls) => [cls.values, pick(cls)]);
  if (!cases.length) return pick(fallback);
  return ['match', ['coalesce', ['get', property], ''], ...cases, pick(fallback)] as unknown as ExpressionSpecification;
}

/** er:type filter for the occurrence layer (null = draw every occurrence). */
export function occurrenceFilter(projectsAndDepositsOnly: boolean): FilterSpecification | null {
  return projectsAndDepositsOnly
    ? ['in', ['coalesce', ['get', 'type'], ''], ['literal', PROJECT_AND_DEPOSIT_TYPES]]
    : null;
}

function overlayLayer(def: LayerDef): LayerSpecification {
  const base = { id: def.typeName, source: def.typeName, layout: { visibility: def.visible ? 'visible' : 'none' } } as const;
  if (def.shape === 'circle') {
    const by = def.classifyBy ?? '';
    const layer: CircleLayerSpecification = {
      ...base,
      type: 'circle',
      paint: {
        'circle-color': classify(by, def.classes, (c) => c.fill),
        'circle-radius': classify(by, def.classes, (c) => c.size / 2),
        'circle-stroke-color': classify(by, def.classes, (c) => c.stroke),
        'circle-stroke-width': 0.8,
        'circle-opacity': def.opacity,
        'circle-stroke-opacity': def.opacity,
      },
    };
    return layer;
  }
  const layer: SymbolLayerSpecification = {
    ...base,
    type: 'symbol',
    layout: {
      ...base.layout,
      'icon-image': classify(def.classifyBy ?? '', def.classes, (c) => imageId(def, c)),
      // every feature is drawn, as GeoServer's WMS did
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
    paint: { 'icon-opacity': def.opacity },
  };
  return layer;
}

/** The whole map style: OSM raster basemap, ERML overlays (empty until the snapshot loads), highlights. */
export function buildStyle(siteBase: string): StyleSpecification {
  return {
    version: 8,
    // string concatenation, not new URL(): the {fontstack}/{range} braces must stay unescaped
    glyphs: siteBase + GLYPHS_PATH,
    sources: {
      [BASEMAP_ID]: { type: 'raster', tiles: BASEMAP.tiles, tileSize: 256, maxzoom: BASEMAP.maxzoom, attribution: BASEMAP.attribution },
      ...Object.fromEntries(OVERLAY_LAYERS.map((def) => [def.typeName, empty()])),
      [CHILDREN_ID]: empty(),
      [SELECTION_ID]: empty(),
    },
    layers: [
      { id: BASEMAP_ID, type: 'raster', source: BASEMAP_ID },
      ...OVERLAY_LAYERS.map(overlayLayer),
      {
        id: CHILDREN_ID, type: 'circle', source: CHILDREN_ID,
        paint: { 'circle-radius': 6, 'circle-color': CGI_PURPLE, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 },
      },
      {
        id: CHILD_LABELS_ID, type: 'symbol', source: CHILDREN_ID,
        layout: {
          visibility: 'none',
          'text-field': ['get', 'name'],
          'text-font': [LABEL_FONT],
          'text-size': 12,
          'text-anchor': 'left',
          'text-offset': [0.9, 0],
          'text-padding': 2,
        },
        paint: { 'text-color': CGI_DEEP, 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 },
      },
      // CGI purple ring with a white halo, visible on any symbol colour
      {
        id: `${SELECTION_ID}-halo`, type: 'circle', source: SELECTION_ID,
        paint: { 'circle-radius': 9, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 6 },
      },
      {
        id: `${SELECTION_ID}-ring`, type: 'circle', source: SELECTION_ID,
        paint: { 'circle-radius': 10.5, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': CGI_PURPLE, 'circle-stroke-width': 3 },
      },
    ],
  };
}

/** A square marker (SLD WellKnownName "square") as RGBA pixels for map.addImage. */
export function squareImage(cls: SymbolClass, ratio = IMAGE_PIXEL_RATIO): ImageData {
  const size = Math.ceil((cls.size + 1) * ratio);  // +1 px so the stroke is not clipped
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const line = 0.8 * ratio;
  const inset = (size - cls.size * ratio) / 2 + line / 2;
  ctx.fillStyle = cls.fill;
  ctx.strokeStyle = cls.stroke;
  ctx.lineWidth = line;
  ctx.fillRect(inset, inset, size - 2 * inset, size - 2 * inset);
  ctx.strokeRect(inset, inset, size - 2 * inset, size - 2 * inset);
  return ctx.getImageData(0, 0, size, size);
}
