---
name: maplibre-map
description: >-
  Change the MapLibre GL JS map in the Angular UI: layers, symbology ported from the GeoServer SLDs,
  labels and glyphs, click identify, highlights and fitting. Use when adding a map layer, changing
  colours or classes, porting an SLD rule, adding labels in a new script, or debugging clicks, the
  worker or the style.
---

# MapLibre Map

MapLibre GL JS 6 renders the snapshot's GeoJSON indexes. The style is code, generated from
`ui/src/app/config.ts`.

## When to Use

- Adding a layer or changing symbology
- Porting or changing an SLD (the two must stay equivalent)
- Labels, glyphs, fonts
- Click, hover, selection and family-fit behaviour

## Quick Reference

| File | Role |
|------|------|
| `config.ts` | `OVERLAY_LAYERS` (bottom → top), `COMMODITY_CLASSES`, `MINE_STATUS_CLASSES`, paths, bounds |
| `map-style.ts` | `buildStyle()`, `classify()`, `occurrenceFilter()`, `squareImage()`, layer ids |
| `map-view.ts` | Map creation, worker URL, effects that push state into the style, `identify()` |
| `layers-panel.ts` | HTML legend from the same classes |
| `geoserver_data/styles/erml_*.sld` | The rules being mirrored |

Symbol class shape:

```ts
{ key: 'gold', title: 'Gold', values: ['gold'], fill: '#E6B800', stroke: '#5C4A00', size: 10 }
```

`classify('commodity', COMMODITY_CLASSES, c => c.fill)` builds
`['match', ['coalesce', ['get', 'commodity'], ''], 'gold', '#E6B800', …, <other>]`.

## Rules

1. **Symbology has one meaning.** Change the SLD and `config.ts` together; values are slugs in
   MapLibre and full vocabulary URIs in the SLD.
2. A new layer: add it to `OVERLAY_LAYERS`, to the export's `LAYERS` (so the GeoJSON exists), and to
   `map-style.ts` only if it needs a new shape.
3. No external style JSON, no API keys, no glyph or sprite servers. Squares are canvas images added
   with `addImage` at `pixelRatio: 2`.
4. Labels need glyph PBFs in `ui/public/fonts/noto-sans-medium/` for every Unicode range shown
   (present: 0-255, 256-511, 8192-8447).
5. Clicks: `queryRenderedFeatures` with a 6 px box, then resolve the `id` property with
   `DataService.ref()`. Don't trust rendered feature properties.
6. The worker: `angular.json` copies `maplibre-gl-worker.mjs` to `maplibre/`; `map-view.ts` calls
   `setWorkerUrl(new URL(MAPLIBRE_WORKER_PATH, siteBase).href)` (`siteBase` from `document.baseURI`). Keep both if upgrading.
7. Build URLs from `document.baseURI`; the site lives under `/erml3-testbed/`.

## Loading Files

| File | When to read |
|------|--------------|
| `references/sld-to-maplibre.md` | Mapping SLD constructs to MapLibre expressions |
| `docs/3-features/map-and-layers.md` | Current layers and behaviour |
| `ui/src/app/map-style.ts` | Before adding layers |
