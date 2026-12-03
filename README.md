# ERML 3.0 Test Bed

> EarthResourceML 3.0 in practice: a fully attributed synthetic dataset, joined to the CGI
> vocabularies and the ICS chart, presented by a static MapLibre site with no server.

The test bed shows what a reader can do with data that follows the EarthResourceML 3.0 release
candidate. Every ERML feature type in the value chain is populated, from mineral systems through
occurrences, mines and mining activities to processing plants, and every coded value is a
vocabulary URI. The site reads it straight from this repository, labels it in twelve languages from
the vocabularies, places it on the ICS chart, and writes schema-valid ERML 3.0 GML for any feature.

**Live site:** <https://koalageo.github.io/erml3-testbed/> (once GitHub Pages is enabled; see
[deployment](docs/5-technical/deployment.md)).

## Quick Start

```bash
cd ui && npm ci && npm start          # http://localhost:4200
```

No server, database or API key is needed: the data is in `ui/public/data`.

## What It Shows

| | |
|---|---|
| **Map** | Occurrences, mines, processing plants, mineral-system footprints, value-chain links and strike/dip symbols; colour by commodity, ICS age, deposit type or occurrence type |
| **SKOS filters** | Pick "precious metal" and get gold, silver and the platinum group; pick "Archean" and get every Neoarchean deposit; mines and plants follow their deposits |
| **ICS chart strip** | Eons, eras and periods in the official colours, a histogram of mineralisation ages, labels in 12 languages; click a unit to filter |
| **Feature overview** | Geologic history on the time scale, resource and reserve estimates by category, mine status timeline, orientation compass, process flow, products and waste |
| **Full record** | Every ERML property of the feature in schema order, and the ones it leaves empty |
| **Linked data** | The value chain around a feature as a graph, with the ERML association properties |
| **GML and JSON** | The ERML 3.0 GML document for any feature (validated against the XSDs in CI), and its JSON |
| **ERML model** | All 35 classes and their properties, with how often the dataset fills each and which vocabularies they use |
| **Vocabularies** | 313 terms from 34 schemes: definitions, hierarchy, ICS ages, links to the source, and where each term is used |

## Project Structure

```
erml3-testbed/
├── tools/                  # generator, checks, GML validation, vocabulary build (Node, Python stdlib)
├── ui/                     # Angular 22 + MapLibre GL JS site
│   ├── src/app/            # class table, GML writer, dataset indexes, components
│   └── public/
│       ├── data/           # the dataset and vocabularies (generated; committed)
│       └── schemas/        # ERML 3.0 RC XSD
├── docs/                   # project documentation
└── .claude/skills/         # agent skills for working on this repo
```

## How It Works

```
 CGI SKOS vocabularies ─┐
 ICS chart (Turtle) ────┼─▶ build_vocabularies.py ─▶ vocabularies.json ─┐
 test bed schemes ──────┘                                              ├─▶ Angular + MapLibre ─▶ GitHub Pages
 erml-schema.ts (class table) ─▶ generate-data.mjs ─▶ *.geojson ────────┘     (GML written in the browser)
                                  check-data.mjs, validate-gml.mjs (CI)
```

1. **Vocabularies.** CGI and ERML SKOS schemes and the ICS chart are read from pinned commits of
   their source repositories; five small test bed schemes fill the gaps.
2. **Data.** A seeded generator writes the six feature types as GeoJSON whose properties use ERML
   element names, guided by the class table in `ui/src/app/erml-schema.ts`.
3. **Checks.** CI checks every property against the class table and vocabularies, confirms the data
   matches a fresh run, and validates every feature as ERML 3.0 GML with xmllint.
4. **Present.** The UI loads the files, indexes links and term usage, and draws everything in the
   browser. GitHub Pages hosts it.

## Commands

```bash
# UI
cd ui && npm start                       # dev server on :4200
cd ui && npx ng build                    # production build → ui/dist/erml-testbed/browser

# Data
node tools/generate-data.mjs             # regenerate the dataset
node tools/check-data.mjs                # dataset rules
node tools/validate-gml.mjs              # validate every feature as ERML 3.0 GML (xmllint)
python3 tools/build_vocabularies.py --cache .vocab-cache   # rebuild the vocabularies
```

## Documentation

Start at [docs/README.md](docs/README.md). The encoding is
[docs/2-specification/erml-json.md](docs/2-specification/erml-json.md), and which parts of ERML 3.0
are populated is [docs/2-specification/erml-3.0-coverage.md](docs/2-specification/erml-3.0-coverage.md).

## Data

All features are invented test data; names, places and figures do not describe real deposits or
mines. Identifiers are minted under `http://example.org/erml3-test/id/` so they are never mistaken
for real records. Vocabularies: CGI and EarthResourceML vocabularies (CGI, CC BY 4.0) and the
International Chronostratigraphic Chart (International Commission on Stratigraphy, CC BY 4.0).
