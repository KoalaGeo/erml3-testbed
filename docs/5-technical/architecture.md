# Architecture

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> Three stages: a GeoPackage holds the data, GeoServer App-Schema publishes it as ERML 3.0, and a
> static site presents a snapshot of what GeoServer published.

---

## Overview

```
                 maintainer's machine                              GitHub
┌────────────────────────────────────────────────────┐   ┌───────────────────────────────┐
│ GA ERML 2.0 WFS ──harvest──▶ erml3.gpkg            │   │                               │
│   (+ synthetic fill)            │                  │   │  .github/workflows/pages.yml  │
│                                 ▼                  │   │   test export → ng build      │
│              GeoServer 3.0.2 App-Schema            │   │        │                      │
│   app-schema-mappings/*.xml → er:/gsmlb: features  │   │        ▼                      │
│              WFS 2.0 · WMS · :8088                 │   │  GitHub Pages                 │
│                                 │                  │   │  /erml3-testbed/              │
│                                 ▼                  │   │   index.html, main-*.js       │
│           tools/export_static.py                   │   │   maplibre/ fonts/            │
│   GetFeature (paged, EPSG:4283) → ui/public/data ──┼──▶│   data/  ◀── fetch() ── UI    │
└────────────────────────────────────────────────────┘   └───────────────────────────────┘
                 git commit + push
```

## Stages

| Stage | Component | Input | Output |
|-------|-----------|-------|--------|
| Store | `erml3.gpkg` (not in repo) | GA ERML 2.0 WFS harvest + synthetic rows | Relational tables |
| Publish | GeoServer + `geoserver_data/` | GeoPackage | ERML 3.0 GML over WFS 2.0; WMS maps |
| Snapshot | `tools/export_static.py` | WFS GetFeature responses | `ui/public/data/` (GML, GeoJSON, manifest, XSDs) |
| Present | Angular + MapLibre (`ui/`) | `data/` over HTTP | Map, info, search |
| Deploy | GitHub Actions | repo at `main` | Pages site |

## Why a Snapshot

The earlier UI called GeoServer directly (WMS for the map, WFS for identify, search and info). That
needs a running Java server with the GeoPackage beside it. The snapshot keeps the part that matters,
ERML 3.0 GML exactly as GeoServer wrote it, and moves everything else (rendering, hit testing,
search) to the browser:

| Was (GeoServer) | Now (static) |
|-----------------|--------------|
| WMS `GetMap` with SLD | MapLibre layers from GeoJSON, symbology ported from the SLDs |
| WMS `GetLegendGraphic` | HTML legend from `config.ts` |
| WFS `GetFeature` BBOX on click | `queryRenderedFeatures` → index → per-feature GML |
| WFS `PropertyIsLike` search | Index search in memory |
| WFS `GetFeature` by id for the info pane | `data/gml/<Type>/<id>.xml` |
| `er:OccurrenceSummary` CQL for children | `parent` property in the index |

GeoServer remains the reference publisher, and the about pane explains how to run it.

## UI Components

```
App (app.ts)
├── LayersPanel / AboutPanel           left pane
├── MapView                            MapLibre map
├── InfoPanel / SearchPanel            right pane
├── StateService                       signals: panes, layers, selection, search, family filter
└── DataService                        resource(): manifest + GeoJSON → refs, byId, childrenOf
                                       feature(ref): fetch GML → erml-gml.ts → FeatureInfo
```

- `config.ts` is the single source of layer, symbology and path settings.
- `map-style.ts` turns `config.ts` into a MapLibre style; `map-view.ts` drives it from state.
- `erml-gml.ts` is the only code that reads GML. It parses by namespace URI and local name.

## Deployment Paths

All URLs come from `document.baseURI`, so the same build works at `/` (dev server) and at
`/erml3-testbed/` (Pages). See [deployment.md](deployment.md).
