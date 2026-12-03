# ERML 3.0 JSON Encoding

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> How the dataset in `ui/public/data/` encodes ERML 3.0: one GeoJSON file per feature type,
> ERML element names as property names, typed values, and links by `gml:identifier`. The class
> table in `ui/src/app/erml-schema.ts` is the machine-readable form of this document.

---

## Files

| File | Feature type | Features | Geometry |
|------|--------------|----------|----------|
| `mineral-occurrences.geojson` | `er:MineralOccurrence` | 449 | Point |
| `mines.geojson` | `er:Mine` | 88 | Point |
| `mining-activities.geojson` | `er:MiningActivity` | 96 | Point |
| `processing-plants.geojson` | `er:ProcessingPlant` | 58 | Point |
| `processing-activities.geojson` | `er:ProcessingActivity` | 58 | Point |
| `mineral-systems.geojson` | `er:MineralSystem` | 21 | `null` |
| `vocabularies.json` | — | 1316 concepts | see [vocabularies.md](vocabularies.md) |

Each file is a GeoJSON `FeatureCollection` with foreign members `featureType`, `name`,
`description` and `synthetic`. Coordinates are lon/lat (CRS84), written to GML as
`srsName="http://www.opengis.net/def/crs/OGC/1.3/CRS84"`.

## Features

```json
{
  "type": "Feature",
  "id": "mine.200001",
  "featureType": "er:Mine",
  "geometry": { "type": "Point", "coordinates": [118.56347, -27.03733] },
  "properties": {
    "identifier": "http://example.org/erml3-test/id/mine/200001",
    "name": "Saltpan Valley Mine",
    "status": [{ "startDate": "2009-04-15", "status": { "href": "http://resource.geosciml.org/classifier/cgi/mine-status/care-and-maintenance", "title": "care and maintenance" } }],
    "relatedPlant": [{ "href": "http://example.org/erml3-test/id/processingplant/400001", "title": "Saltpan Valley CIL Plant" }]
  }
}
```

| Member | GML |
|--------|-----|
| `id` | `@gml:id` |
| `properties.identifier` | `gml:identifier` (codeSpace `http://www.ietf.org/rfc/rfc2616`) |
| `properties.name` | `gml:name` |
| `geometry` | the shape of the feature's `occurrence` (`gsmlb:MappedFeature` or `er:MiningFeatureOccurrence`) |
| other properties | ERML properties, by local name, in any order (the writer orders them by the XSD sequence) |

Properties with a maximum above 1 are always arrays. Nested objects follow the same rules; a nested
GML feature (Commodity, ExplorationActivity, GeologicEvent, OreMeasureObservation, MiningWaste,
Product, MappedFeature) has an `id`, and the writer generates `gml:id`s for the rest.

## Value kinds

| Kind | JSON | GML |
|------|------|-----|
| `term` | `{ "href", "title" }` | `xlink:href` + `xlink:title` on the property |
| `category` | `{ "href", "title" }` | `swe:Category` with `swe:identifier` and `swe:label` |
| `link` | `{ "href", "title" }` | association by `gml:identifier`; written inline where the class table says `inline` |
| `local` | `{ "href": "#id" }` or `"<identifier>#id"` | reference to an object by `gml:id`, in this or another feature |
| `quantity` | `{ "value", "uom" }` | `swe:Quantity` |
| `range` | `{ "min", "max", "uom" }` | `swe:QuantityRange` |
| `gsmlRange` | `{ "min", "max", "uom" }` | `gsmlb:GSML_QuantityRange` (adds `lowerValue`, `upperValue`) |
| `instant` | `"YYYY-MM-DD"` or `null` | `gml:TimeInstant`; `null` → `xsi:nil`, `nilReason="unknown"` |
| `period` | `{ "begin", "end" }` | `gml:TimePeriod`; `null` unknown, `"now"` ongoing |
| `citation` | `{ "title" }` | `cit:CI_Citation` |
| `object` | `{ ... }` | a nested object; where several classes are allowed, `"class"` names it |
| `string`, `boolean`, `integer` | JSON scalars | element text |

## Links

| Property | On | Points at | Inverse |
|----------|----|-----------|---------|
| `parent` / `child` | MineralOccurrence | MineralOccurrence | each other |
| `geneticDescription` | MineralOccurrence | MineralSystem | `resultantResource` |
| `resourceExtraction` | MineralOccurrence | MiningActivity | `deposit` |
| `relatedActivity` | Mine | MiningActivity | `associatedMine` |
| `relatedActivity` | ProcessingPlant | ProcessingActivity | `associatedPlant` |
| `relatedPlant` | Mine | ProcessingPlant | `relatedMine` |
| `relatedMine` | Mine | Mine | — |
| `commodityOfInterest` | CommodityMeasure | a `Commodity` by `gml:id` (`local`) | — |

Both directions are recorded, and `tools/check-data.mjs` checks they agree. Waste measures on
mining and processing activities point at the deposit's `er:Commodity` with
`"<identifier>#<gml:id>"`.

## Checks

`node tools/check-data.mjs` enforces, for every feature:

| Rule | |
|------|---|
| Keys | every property is in the class table; required properties are present |
| Cardinality | arrays where the maximum is above 1, within min..max |
| Shapes | each value matches its kind |
| Identifiers | `gml:id` unique across the dataset (5454); identifiers under `IDENTIFIER_BASE` |
| Links | targets exist, have an allowed type, and record the inverse |
| Local references | resolve to an object of the right class (`commodityOfInterest` → Commodity) |
| Vocabularies | every CGI, ICS and test bed URI is in `vocabularies.json`, and `title` equals its label |
| Geometry | `null` exactly when the class has no `occurrence` property |

`node tools/validate-gml.mjs` then writes every feature as GML and validates it with `xmllint`.
