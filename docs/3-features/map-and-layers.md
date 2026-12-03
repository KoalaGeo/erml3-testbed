# Map and Layers

| | |
|---|---|
| **status** | ✅ complete |
| **updated** | 2026-12-03 |

> One MapLibre map shows every located ERML feature type, coloured from the vocabularies, with
> filters that understand vocabulary hierarchy and the links between features.

---

## Layers

Bottom to top. All GeoJSON is derived in the browser (`map-data.ts`) from the dataset summaries.

| Layer | Source | Symbol | Toggle |
|-------|--------|--------|--------|
| Mineral systems | `er:MineralSystem` + its `er:resultantResource` | Buffered hull of the visible resources, dashed outline in the deposit type's colour, name along the outline | ✅ on |
| Value chain links | `er:MiningActivity` (`deposit` → `associatedMine`), `er:relatedPlant` | Dashed lines: brown deposit → mine, green mine → plant | off |
| Selection links | links of the selected feature, both directions | Purple lines and rings | always |
| Mineral occurrences | `er:MineralOccurrence` | Circles; size by `er:type`, colour by the chosen scheme | ✅ on |
| Orebody strike and dip | `er:planarOrientation` | Strike line with dip tick, rotated by azimuth, dip in degrees (zoom ≥ 6.5) | ✅ on |
| Processing plants | `er:ProcessingPlant` | Diamonds by `er:status` | ✅ on |
| Mines | `er:Mine` | Squares by the newest `er:MineStatus` | ✅ on |
| Labels | names of projects and deposits (zoom ≥ 6), mines (zoom ≥ 7) | Noto Sans Medium | with their layer |

## Colour by

| Option | Read from | Colours |
|--------|-----------|---------|
| First commodity | `er:commodityDescription` with `er:commodityRank` 1 | `COMMODITY_CLASSES` in `config.ts` |
| Age of mineralisation | the "Mineralisation" `gsmlb:GeologicEvent`'s numeric age | the ICS chart colour of the Period (Era before periods) containing it |
| Deposit type | `er:classification/er:mineralDepositType` | `MODEL_COLOURS` |
| Occurrence type | `er:type` | `OCCURRENCE_TYPE_CLASSES` |

The legend counts the visible occurrences per item. Age and deposit type items are vocabulary
terms: clicking one filters to it.

## Filters

| Filter | Matches | Hierarchy |
|--------|---------|-----------|
| Commodity | any commodity of the occurrence | narrower terms included: "precious metal" takes gold, silver, PGM |
| Deposit type | `er:mineralDepositType` | groups (magmatic, hydrothermal, ...) take their members |
| Age | mineralisation interval overlaps the ICS unit | Eon, Era or Period |
| Uses term | features that use the term anywhere in their record | exact term (set from the vocabulary browser) |
| Occurrence types | `er:type` checkboxes | |

Mines, activities and plants pass a commodity, deposit type or age filter when a deposit they work
passes it (through `er:relatedActivity` → `er:deposit`, and `er:relatedMine` for plants). A mineral
system shows while any of its resources does, and its footprint shrinks to them. The counts table
shows visible / total per feature type.

## Click and hover

Hovering shows the name and type. A click within 6 px opens the feature; several overlapping
features are listed. Footprints only count when no point is under the pointer.

## Files

| File | Role |
|------|------|
| `ui/src/app/config.ts` | Symbol classes, colours, overlays, languages |
| `ui/src/app/map-data.ts` | GeoJSON and legend from the dataset |
| `ui/src/app/map-style.ts` | MapLibre style and canvas icons |
| `ui/src/app/map-view.ts` | Map component: sources, visibility, click, hover, zoom requests |
| `ui/src/app/state.service.ts` | Filters, colour by, layers, `visible` set |
