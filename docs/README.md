# ERML 3.0 Test Bed Documentation

> How EarthResourceML 3.0 is published, snapshotted and presented in this test bed.

---

## Quick Links

| I want to... | Go to |
|--------------|-------|
| Understand why this exists | [1-vision/purpose.md](1-vision/purpose.md) |
| See which parts of ERML 3.0 are populated | [2-specification/erml-3.0-coverage.md](2-specification/erml-3.0-coverage.md) |
| Know what the export writes and the UI reads | [2-specification/static-snapshot.md](2-specification/static-snapshot.md) |
| Know where the data comes from | [2-specification/data-sources.md](2-specification/data-sources.md) |
| See what the UI does | [3-features/README.md](3-features/README.md) |
| Run GeoServer and the UI locally | [5-technical/local-development.md](5-technical/local-development.md) |
| Change an App-Schema mapping | [5-technical/geoserver-app-schema.md](5-technical/geoserver-app-schema.md) |
| Regenerate the published data | [5-technical/snapshot-export.md](5-technical/snapshot-export.md) |
| Deploy to GitHub Pages | [5-technical/deployment.md](5-technical/deployment.md) |
| Check a known GeoServer problem | [5-technical/known-issues.md](5-technical/known-issues.md) |
| See what is next | [4-roadmap/current.md](4-roadmap/current.md) |

---

## Project Status

```
Publishing (GeoServer App-Schema)  ████████████████████  done for MineralOccurrence, Mine, MiningActivity
Static snapshot export             ████████████████████  done; first full export from the GeoPackage pending
MapLibre UI                        ████████████████░░░░  parity with the OpenLayers UI, more to show
GitHub Pages deployment            ██████████████░░░░░░  workflow ready; Pages to be enabled
Documentation                      ████████████████░░░░  this set
Reproducible data build            ████░░░░░░░░░░░░░░░░  harvest and mapping generator not in the repo
```

---

## Feature Map

```
┌───────────────────────────── ERML 3.0 Test Bed ─────────────────────────────┐
│                                                                             │
│  PUBLISH (local)              SNAPSHOT (local)            PRESENT (Pages)   │
│  ┌───────────────────┐       ┌───────────────────┐       ┌───────────────┐  │
│  │ GeoPackage        │       │ export_static.py  │       │ MapLibre map  │  │
│  │   ↓ App-Schema    │ WFS   │  per-feature GML  │ files │ Layers+legend │  │
│  │ ERML 3.0 features │──────▶│  GeoJSON indexes  │──────▶│ Info panel    │  │
│  │ WFS 2.0 / WMS     │ 2.0   │  manifest, XSDs   │       │ Search        │  │
│  └───────────────────┘       └───────────────────┘       │ Parent/child  │  │
│                                                          │ View GML      │  │
│                                                          └───────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Documentation Structure

| Section | Purpose | Key documents |
|---------|---------|---------------|
| [1-vision](1-vision/) | Why, for whom, principles | `purpose.md`, `principles.md` |
| [2-specification](2-specification/) | What is published and the contracts | `erml-3.0-coverage.md`, `static-snapshot.md`, `data-sources.md` |
| [3-features](3-features/) | What the UI does | `README.md`, one file per feature |
| [4-roadmap](4-roadmap/) | What is next | `current.md`, `backlog.md` |
| [5-technical](5-technical/) | How it is built and run | `architecture.md`, `local-development.md`, `geoserver-app-schema.md`, `snapshot-export.md`, `deployment.md`, `known-issues.md` |

---

## Key Concepts

| Concept | Meaning here |
|---------|--------------|
| **ERML 3.0** | EarthResourceML 3.0 release candidate, the CGI-IUGS standard for mineral occurrences, mines and mining activity (namespace `http://xmlns.earthresourceml.org/EarthResource/3.0`, prefix `er`) |
| **App-Schema** | GeoServer extension that maps relational tables to a complex GML application schema |
| **Chained feature** | A nested type (Commodity, OreMeasureObservation, ...) mapped in its own `FeatureTypeMapping` and joined to its parent by `FEATURE_LINK` |
| **Snapshot** | The static files in `ui/public/data`: GML per feature, GeoJSON indexes, manifest, schemas |
| **Index** | The GeoJSON point files: one per type, properties derived from the GML, used to draw, click and search |
| **Slug** | The last path segment of a vocabulary URI (`.../commodity-code/gold` → `gold`), used to classify symbols |
| **Synthetic content** | Invented test data for ERML 3.0 properties GA cannot supply; tagged in the UI |
| **Sample snapshot** | A snapshot built from `tools/fixtures` (`"sample": true`); lets the UI run without GeoServer |

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| Source data | GeoPackage (SQLite) harvested from the GA EarthResource WFS |
| Publishing | GeoServer 3.0.2 WAR overlay (Maven), App-Schema, features templating, Jetty |
| Standard | ERML 3.0 RC, GeoSciML Basic 4.1, SWE Common 2.0, GML 3.2, ISO 19115-3 citations |
| Export | Python 3 standard library |
| UI | Angular 22 (standalone, zoneless, signals), TypeScript 6 |
| Map | MapLibre GL JS 6, OpenStreetMap raster tiles, self-hosted Noto Sans glyphs |
| Hosting | GitHub Pages via GitHub Actions |

---

## Getting Started

```bash
cd ui && npm ci && npm start             # UI on :4200 with the committed snapshot
python3 tools/test_export.py             # export tests, no GeoServer needed
```

Then read [5-technical/local-development.md](5-technical/local-development.md) to run GeoServer and
publish a full snapshot.
