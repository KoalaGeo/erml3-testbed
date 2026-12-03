# ERML 3.0 Test Bed UI

Angular 22 + MapLibre GL JS 6. A static single-page app that reads the ERML 3.0 snapshot in
`public/data/` (written by `tools/export_static.py`) and parses the GML in the browser.

```bash
npm ci
npm start                                   # http://localhost:4200
npx ng build --base-href /erml3-testbed/    # as GitHub Pages serves it → dist/erml-testbed/browser
```

| File | Role |
|------|------|
| `src/app/config.ts` | Snapshot paths, layers, symbology (kept equivalent to the GeoServer SLDs) |
| `src/app/data.service.ts` | Loads `manifest.json` and the GeoJSON indexes; fetches per-feature GML |
| `src/app/erml-gml.ts` | ERML 3.0 GML → view models in `models.ts` |
| `src/app/map-style.ts`, `map-view.ts` | MapLibre style and map |
| `src/app/state.service.ts` | Signals shared by panels and map |
| `src/app/*-panel.ts` | Layers, about, search and information panes |
| `public/fonts/` | Noto Sans Medium glyph PBFs for map labels |

See the repository [README](../README.md), [CLAUDE.md](../CLAUDE.md) and
[docs/3-features](../docs/3-features/README.md).
