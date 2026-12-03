# Map and Layers

| | |
|---|---|
| **status** | ✅ complete |
| **updated** | 2026-12-03 |
| **code** | `ui/src/app/map-view.ts`, `map-style.ts`, `config.ts`, `layers-panel.ts` |

> A MapLibre map of the snapshot's GeoJSON indexes, styled to match the GeoServer SLDs.

---

## Layers

Drawn bottom to top:

| Layer | Source | Symbol | Default | Clickable |
|-------|--------|--------|---------|-----------|
| Basemap (OpenStreetMap) | `tile.openstreetmap.org` raster | | on | |
| Mining activities `er:MiningActivity` | `mining-activities.geojson` | red 6 px square (GeoServer default point style) | off | no |
| Mines `er:Mine` | `mines.geojson` | 14–16 px square by most recent status | on | yes |
| Mineral occurrences `er:MineralOccurrence` | `mineral-occurrences.geojson` | 8–10 px circle by first commodity | on | yes |
| Children | the selected occurrence's children | purple circle, labelled when isolated | | yes |
| Selection | selected feature (and parent when isolated) | purple ring, white halo | | |

## Symbology

The classes in `config.ts` are a port of these SLDs:

| SLD | MapLibre |
|-----|----------|
| `erml_mineraloccurrence_first_commodity.sld` | `COMMODITY_CLASSES` → `circle-color`/`circle-radius` `match` on `commodity` |
| `erml_mineraloccurrence_projects_deposits.sld` | same classes + `PROJECT_AND_DEPOSIT_TYPES` filter on `type` |
| `erml_mine_status.sld` | `MINE_STATUS_CLASSES` → `icon-image` `match` on `status`; square images drawn on a canvas at 2× |

The SLDs filter on full vocabulary URIs through App-Schema property paths
(`er:commodityDescription[1]/er:Commodity/er:commodity/@xlink:href`); MapLibre matches the slug the
export derived from the same path. The legend is HTML generated from the same classes, replacing WMS
`GetLegendGraphic`.

## Behaviour

- Opens fitted to Australia (112°E–154°E, 44°S–9°S). Rotation and pitch are off.
- **Projects and deposits only** (default on) draws occurrences with `er:type` project or deposit, as
  the old WMS style did. Turn it off to see every occurrence type.
- Per-layer visibility and opacity; legend shown while a layer is visible.
- Hovering a clickable feature shows a pointer cursor.
- Clicking queries rendered features within 6 px. Children win over other layers. One hit opens; several
  are listed in the Information pane ("← N features here" returns to the list).
- While the map is filtered to a family (see [parent-child-navigation.md](parent-child-navigation.md)),
  only the family is drawn and clickable.

## Implementation notes

- The style is built in code (`buildStyle`), with empty GeoJSON sources filled when the snapshot loads.
- MapLibre 6 finds its worker relative to its own module, which bundling breaks; `angular.json` copies
  `maplibre-gl-worker.mjs` to `maplibre/` and `map-view.ts` calls `setWorkerUrl`.
- Labels use self-hosted Noto Sans Medium glyphs (`ui/public/fonts/`, Latin, Latin Extended and general
  punctuation ranges).
