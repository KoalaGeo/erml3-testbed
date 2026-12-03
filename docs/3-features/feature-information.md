# Feature Information

| | |
|---|---|
| **status** | ✅ complete |
| **updated** | 2026-12-03 |
| **code** | `ui/src/app/info-panel.ts`, `erml-gml.ts`, `models.ts`, `data.service.ts` |

> The Information pane shows the selected feature's ERML 3.0 content, parsed in the browser from the
> feature's GML document.

---

## How it loads

1. A click, search result or link gives a `FeatureRef` from the index (id, name, type).
2. `DataService.feature()` fetches `data/gml/<Type>/<gml:id>.xml` (cached, 64 most recent).
3. `parseFeatureCollection()` walks the document by namespace and local name into a
   `MineralOccurrenceInfo` or `MineInfo`.
4. The panel renders the view model. *View ERML 3.0 GML* links to the same document.

## Mineral occurrence

| Section | ERML 3.0 source |
|---------|-----------------|
| Identifier, title | `gml:identifier`, `gml:name` |
| Type | `er:type` |
| Deposit model | `er:classification/er:MineralDepositModel/er:mineralDepositType` |
| Expression, form, shape | `er:expression`, `er:form`, `er:shape` (`swe:Category` labels) |
| Parent | `er:parent` (link opens it) |
| Location, accuracy, located by | `gsmlb:occurrence/gsmlb:MappedFeature`: `gsmlb:shape`, `gsmlb:positionalAccuracy`, `gsmlb:observationMethod` |
| Children | snapshot index (occurrences whose `er:parent` is this one) |
| Commodities | `er:commodityDescription/er:Commodity`, sorted by `er:commodityRank` |
| Ore estimates | `er:oreEstimate/er:OreMeasureObservation`, newest first; table of PVR, PBR, MRS, IDR, IFR columns with tonnage and grade (contained amount beneath); other categories listed separately |
| Composition *(synthetic)* | `er:composition/er:EarthResourceMaterial` |
| Exploration history *(synthetic)* | `er:explorationHistory/er:ExplorationActivity` |
| Sources | `er:sourceReference/cit:CI_Citation/cit:title` |
| Mining activities | count of `er:resourceExtraction` |

## Mine

| Section | ERML 3.0 source |
|---------|-----------------|
| Status (one line each) | `er:status/er:MineStatus`: status, start, end |
| Names | `er:mineName/er:MineName` (preferred marked) |
| Location, accuracy, located by | `er:occurrence/er:MiningFeatureOccurrence` |
| Mining activities | `er:relatedActivity/er:MiningActivity`: duration, mining type *(synthetic)*, ore processed, products with grades, waste *(synthetic)* |
| Related mines | `er:relatedMine` |

## Not shown yet

`er:commodityImportance`, `er:cutOffGrade`, `er:includesReserves`, product `er:recovery`, lifespan
versions, and mine source references are published but not displayed. See the
[coverage table](../2-specification/erml-3.0-coverage.md).
