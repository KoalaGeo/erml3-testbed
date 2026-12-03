# ERML 3.0 Test Bed

> EarthResourceML 3.0 in practice: GeoServer App-Schema publishes it, a static MapLibre site reads it.

The test bed takes the Geoscience Australia EarthResource WFS (ERML 2.0), remaps it to the
EarthResourceML 3.0 release candidate, publishes it through GeoServer App-Schema as WFS 2.0, and
presents it in a map UI. The site you browse is a static snapshot of that WFS output: every detail
it shows is parsed from the ERML 3.0 GML document of the feature.

**Live site:** <https://koalageo.github.io/erml3-testbed/> (once GitHub Pages is enabled; see
[deployment](docs/5-technical/deployment.md)).

## Quick Start

Run the UI against the snapshot committed in `ui/public/data`:

```bash
cd ui && npm ci && npm start          # http://localhost:4200
```

Rebuild the snapshot from GeoServer (needs the GeoPackage; see
[local development](docs/5-technical/local-development.md)):

```bash
mvn -f geoserver/pom.xml clean package   # build the GeoServer WAR
tools/run_geoserver.sh                   # http://127.0.0.1:8088/geoserver
python3 tools/export_static.py           # writes ui/public/data
```

## Project Structure

```
erml3-testbed/
├── geoserver/              # Maven WAR overlay: GeoServer 3.0 + App-Schema + features templating
├── geoserver_data/         # GeoServer data directory
│   ├── app-schema-mappings/  # GeoPackage → ERML 3.0 mapping files (the heart of the test bed)
│   ├── styles/             # SLDs (ported to MapLibre in ui/src/app/config.ts)
│   ├── workspaces/         # er (ERML 3.0) and gsmlb (GeoSciML Basic) layers
│   └── www/schemas/erml-3.0/ # the ERML 3.0 RC schemas, served by GeoServer and copied into snapshots
├── tools/
│   ├── run_geoserver.sh    # start GeoServer with this data directory
│   ├── export_static.py    # WFS 2.0 → static snapshot (stdlib Python)
│   ├── mock_wfs.py         # GeoServer stand-in serving tools/fixtures
│   ├── test_export.py      # tests for the export
│   └── fixtures/           # synthetic GetFeature responses
├── ui/                     # Angular 22 + MapLibre GL JS site
│   ├── src/app/            # components, data service, GML parser, map style
│   └── public/data/        # the published snapshot (generated; committed)
├── docs/                   # project documentation
└── .claude/skills/         # agent skills for working on this repo
```

## How It Works

```
 GA EarthResource WFS ──▶ GeoPackage ──▶ GeoServer App-Schema ──▶ tools/export_static.py ──▶ ui/public/data ──▶ MapLibre UI
   (ERML 2.0)          (+ synthetic fill)   (ERML 3.0, WFS 2.0)       (snapshot)              (static files)     (GitHub Pages)
```

1. **Harvest.** The GA ERML 2.0 WFS is harvested into a GeoPackage, and synthetic records fill the
   parts of ERML 3.0 GA cannot supply. The harvest scripts are not in this repository yet.
2. **Publish.** GeoServer App-Schema maps the GeoPackage tables to ERML 3.0 features and serves
   them as WFS 2.0 GML and WMS.
3. **Snapshot.** `tools/export_static.py` pages through WFS GetFeature and writes one GML document per
   feature, GeoJSON point indexes derived from that GML, a manifest, and the schemas.
4. **Present.** The Angular UI draws the indexes with MapLibre and parses a feature's GML when you
   open it. GitHub Pages hosts the result; no server runs in production.

## Features

- **Map** of mineral occurrences by first commodity and mines by most recent status, with the
  GeoServer SLD symbology ported to MapLibre and an HTML legend
- **Feature information** parsed from ERML 3.0 GML: commodities, JORC ore estimates by category,
  composition, exploration history, mine names and statuses, mining activities, products and waste
- **Parent and child occurrences**: open a project to list its deposits, then filter the map to them
- **Search** by name, including every `er:mineName` of a mine
- **View ERML 3.0 GML** for any feature: the document GeoServer published, schema-located
- **Sample snapshot** from synthetic fixtures, so the UI runs without GeoServer

## Commands

```bash
# UI
cd ui && npm start                       # dev server on :4200
cd ui && npx ng build                    # production build → ui/dist/erml-testbed/browser

# GeoServer
mvn -f geoserver/pom.xml clean package   # build the WAR
tools/run_geoserver.sh                   # run on :8088 (PORT=... to change)

# Snapshot
python3 tools/export_static.py                    # full export from GeoServer
python3 tools/export_static.py --max-features 200 # quick partial export
python3 tools/test_export.py                      # export tests (mock WFS)
```

## Documentation

Start at [docs/README.md](docs/README.md). The data contract between the export and the UI is
[docs/2-specification/static-snapshot.md](docs/2-specification/static-snapshot.md), and which parts of
ERML 3.0 are populated is [docs/2-specification/erml-3.0-coverage.md](docs/2-specification/erml-3.0-coverage.md).

## Data

Mineral occurrence, mine and mining activity records © Geoscience Australia, CC BY 4.0, remapped to
ERML 3.0. Synthetic content (composition, exploration history, mining type, products, waste) is
invented test data and is marked as such in the UI. Identifiers are minted under
`http://example.org/erml3-test/id/` so they are never mistaken for GA records.
