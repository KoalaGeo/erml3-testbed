---
name: erml-3
description: >-
  EarthResourceML 3.0 (RC) classes, properties, vocabularies and GML encoding as published by this
  test bed. Use when reasoning about what an ERML 3.0 feature can contain, choosing where a new value
  belongs, reading or writing er:/gsmlb:/swe: XML, interpreting ore estimates (Reserve, Resource,
  CommodityMeasure), or comparing what is mapped against the full model.
---

# ERML 3.0

EarthResourceML 3.0 describes mineral occurrences, mines, mining activities and their commodities,
ore estimates and products. This repo publishes it from GeoServer App-Schema and reads it in the UI.

## When to Use

- Deciding which ERML class or property a value belongs to
- Reading a feature's GML (`ui/public/data/gml/...`) or writing parser code for it
- Adding a property to a mapping or to the UI
- Explaining ore estimate structure (observation → ore amount → measure details)
- Checking what the 3.0 schema allows that the test bed doesn't publish yet

## Quick Reference

| Prefix | Namespace |
|--------|-----------|
| `er` | `http://xmlns.earthresourceml.org/EarthResource/3.0` |
| `gsmlb` | `http://www.opengis.net/gsml/4.1/GeoSciML-Basic` |
| `gml` | `http://www.opengis.net/gml/3.2` |
| `swe` | `http://www.opengis.net/swe/2.0` |
| `cit` / `gco` | `http://standards.iso.org/iso/19115/-3/cit/1.0` / `.../gco/1.0` |
| `xlink` | `http://www.w3.org/1999/xlink` |

Published feature types: `er:MineralOccurrence`, `er:Mine`, `er:MiningActivity`, `er:Commodity`,
`gsmlb:MappedFeature`.

Core shapes:

```
er:MineralOccurrence  (er:EarthResource → gsmlb:GeologicFeature)
├── gml:identifier, gml:name
├── gsmlb:occurrence/gsmlb:MappedFeature/gsmlb:shape      location
├── er:type → mineral-occurrence-type                     project, deposit, occurrence, ...
├── er:commodityDescription/er:Commodity [1..*]           er:commodity, er:commodityRank
├── er:composition/er:EarthResourceMaterial [1..*]        mandatory
├── er:oreEstimate/er:OreMeasureObservation [0..*]
│   └── er:oreAmount/(er:Reserve | er:Resource | er:Endowment | ...)
│       ├── er:ore (swe:Quantity), er:category
│       └── er:measureDetails/er:CommodityMeasure         grade, commodityAmount, commodityOfInterest → #Commodity
├── er:parent, er:child                                   hierarchy (project → deposits)
└── er:resourceExtraction → er:MiningActivity

er:Mine  (er:MiningFeature)
├── er:mineName/er:MineName [1..*]                        isPreferred
├── er:status/er:MineStatus [1..*]                        status, startDate, endDate
├── er:occurrence/er:MiningFeatureOccurrence              location
└── er:relatedActivity/er:MiningActivity                  oreProcessed, producedMaterial/er:Product, producedWaste
```

Rules of thumb:

1. Classifiers are by reference: `xlink:href` = vocabulary URI, `xlink:title` = label.
2. Quantities are `swe:Quantity` with `swe:uom/@code` and `swe:value`.
3. `er:commodityOfInterest` points at a sibling `er:Commodity` by `#gml:id`.
4. Mandatory but unknown → `xsi:nil="true"` with `nilReason`, or an OGC nil URI for a missing term.
5. Parse by namespace URI and local name, never by prefix.

## Loading Files

| File | When to read |
|------|--------------|
| `references/schema.md` | Every class and property in the 3.0 RC XSDs, with cardinality |
| `references/encoding.md` | GML examples, vocabularies, how this repo encodes identifiers and links |
| `docs/2-specification/erml-3.0-coverage.md` | What is mapped, from which source, and shown in the UI |
| `geoserver_data/www/schemas/erml-3.0/*.xsd` | Definitions and annotations (authoritative) |
| `ui/public/data/gml/MineralOccurrence/*.xml` | Real published examples |
