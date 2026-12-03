# Features Overview

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> What the MapLibre UI does with the ERML 3.0 dataset and its vocabularies. Everything runs in the
> browser from `ui/public/`; nothing needs a server.

---

## Feature Map

```
┌─ Explore · ERML model · Vocabularies · About ─────────────────── Feature · Search ─┐
├──────────────┬───────────────────────────────────────────────┬─────────────────────┤
│ Explore      │                    Map                        │ Feature             │
│  colour by   │  mineral systems (footprints)                 │  Overview (charts)  │
│  legend      │  occurrences · mines · plants · strike/dip    │  Full record        │
│  SKOS filters│  value-chain links · selection links          │  Linked data graph  │
│  layers      │                                               │  GML · JSON         │
│ ERML model   ├───────────────────────────────────────────────┤ Search              │
│ Vocabularies │  ICS chart strip: Eon/Era/Period, age         │  features, terms    │
│ About        │  histogram, 12 languages, click to filter     │                     │
└──────────────┴───────────────────────────────────────────────┴─────────────────────┘
```

---

## Feature Categories

| Feature | Description |
|---------|-------------|
| [Map and layers](map-and-layers.md) | Six ERML feature types on one map, colour by commodity, ICS age, deposit type or occurrence type |
| [Filters](map-and-layers.md#filters) | Commodity, deposit type and age filters that follow SKOS hierarchy and the value chain |
| [ICS chart strip](ics-chart.md) | The chronostratigraphic chart with a mineralisation-age histogram; click a unit to filter |
| [Feature information](feature-information.md) | Curated overview per type, the full schema-driven record, and the GML and JSON encodings |
| [Linked data](linked-data.md) | The value chain around a feature as a graph, and links drawn on the map |
| [Vocabulary browser](vocabulary-browser.md) | Every scheme and term the data uses, with definitions, hierarchy, ICS details and usage |
| [Model explorer](model-explorer.md) | The ERML classes and properties with how often the dataset fills each |
| [Search](search.md) | Features by name or identifier, terms by label in any ICS language |

---

## Feature Status

| Feature | Status | Notes |
|---------|--------|-------|
| Map and layers | ✅ | Occurrences, mines, plants, mineral-system footprints, value-chain lines, strike/dip symbols |
| Colour by commodity / ICS age / deposit type / occurrence type | ✅ | Legend with counts; age and type items filter |
| SKOS-aware filters | ✅ | Groups take their narrower terms; mines and plants follow their deposits |
| ICS chart strip | ✅ | 12 languages; selected feature's events marked |
| Feature overview | ✅ | Geologic history, estimates, timelines, compass, process flow, products, waste |
| Full record | ✅ | Every property in XSD order; "show unused" lists the rest of the model |
| Linked data graph | ✅ | Value chain neighbourhood with association properties |
| GML and JSON views | ✅ | Copy and download; GML validated in CI |
| Vocabulary browser | ✅ | Usage counts, "show on map" |
| Model explorer | ✅ | Coverage bars, schemes per property |
| Search | ✅ | |
| Deep links (URL per feature) | 📋 | See backlog |

---

## Pages Summary

The UI is a single page with no router.

| Pane | Purpose | Status |
|------|---------|--------|
| Explore (left) | Tour buttons, colour by and legend, filters, layers | ✅ |
| ERML model (left) | Classes and properties with coverage | ✅ |
| Vocabularies (left) | Schemes, terms, a concept's card and usage | ✅ |
| About (left) | What the test bed is, dataset, sources, licences, downloads | ✅ |
| Feature (right) | The selected feature, in five tabs | ✅ |
| Search (right) | Features and terms | ✅ |
| ICS chart (bottom) | Time scale, histogram, language | ✅ |
