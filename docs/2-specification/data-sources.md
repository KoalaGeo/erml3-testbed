# Data Sources

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> The features are synthetic, made by `tools/generate-data.mjs`; the vocabulary terms are real.
> This page says how the data is made and how to recognise it.

---

## Summary

| Content | Source | Licence |
|---------|--------|---------|
| Features, names, places, figures, dates | `tools/generate-data.mjs` (seed 20261203) | invented for the test bed |
| Vocabulary terms | CGI, EarthResourceML, ICS ([vocabularies.md](vocabularies.md)) | CC BY 4.0 |
| Gap-filling terms | `tools/synthetic-vocabularies.json` | CC0 1.0 |
| Basemap | OpenStreetMap tiles | ODbL, © OpenStreetMap contributors |

An earlier version of the test bed remapped Geoscience Australia's ERML 2.0 service through
GeoServer; that stack is in the history at commit `ef92991`.

## How the generator works

| Step | What it does |
|------|--------------|
| Profiles | 14 deposit profiles (orogenic gold, komatiite nickel, BIF iron, LCT pegmatite, porphyry Cu-Au, IOCG, CD Zn-Pb, Broken Hill type, VHMS, unconformity U, sedimentary Mn, lateritic bauxite, heavy mineral sands, coal measures), each with commodities, host and ore lithologies, alteration, mining and processing methods, form and shape |
| Provinces | 21 boxes across Australia, each with a profile, structural strike, and host, ore and supergene ages, processes and environments |
| Occurrences | Projects with child deposits, then standalone deposits, prospects and occurrences; ages are drawn inside the province's window and named with the finest ICS unit |
| Estimates | JORC or NI 43-101 statements over several years, UNFC classifications for some, endowment and total production for mined deposits |
| Mineral systems | One per province, linked both ways to its resources |
| Mines and activities | Status histories, mining activities with mined material, products and waste with contained metal pointing back at the deposit's commodity |
| Plants | For operating, care-and-maintenance and closed mines, sometimes shared with a nearby mine; processing activities with process flows, feed, products, recovery and tailings |

Every term goes through `term(href)`, which throws if the URI is not in `vocabularies.json`.

## Identifiers

| Type | Pattern | Range |
|------|---------|-------|
| MineralOccurrence | `http://example.org/erml3-test/id/mineraloccurrence/<n>` | 100001– |
| Mine | `.../mine/<n>` | 200001– |
| MiningActivity | `.../miningactivity/<n>` | 300001– |
| ProcessingPlant | `.../processingplant/<n>` | 400001– |
| ProcessingActivity | `.../processingactivity/<n>` | 500001– |
| MineralSystem | `.../mineralsystem/<n>` | 600001– |

`gml:id`s are the lower-case class name and number (`mine.200001`); nested objects extend their
owner's (`commodity.100005.1.gold`, `oremeasureobservation.100005.2025`).

## Regenerating

```bash
node tools/generate-data.mjs           # writes ui/public/data/*.geojson
node tools/check-data.mjs              # must pass
node tools/generate-data.mjs --check   # CI: fails if the committed files differ
```
