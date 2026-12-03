# ERML 3.0 Coverage

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> Which ERML 3.0 classes and properties the test bed populates, where the values come from, and which
> the UI shows. Derived from `geoserver_data/www/schemas/erml-3.0/*.xsd` and
> `geoserver_data/app-schema-mappings/*.xml`.

---

## Summary

The two ERML 3.0 schema files define 34 classes. The mappings populate 16 of them, centred on
`er:MineralOccurrence`, `er:Mine` and `er:MiningActivity`, plus GeoSciML Basic `gsmlb:MappedFeature`
for occurrence locations.

| Area | Mapped | Not mapped |
|------|--------|------------|
| Earth resources | MineralOccurrence, Commodity, EarthResourceMaterial, ExplorationActivity, MineralDepositModel | MineralSystem, EarthResourceDimension, SupergeneProcess |
| Resource estimates | OreMeasureObservation, Reserve, Resource, CommodityMeasure | Endowment, TotalProduction, UNFCClassification |
| Mining features | Mine, MineName, MineStatus, MiningActivity, MiningFeatureOccurrence, MiningWaste, Product, ProductCommodityMeasure | ProcessingPlant, ProcessingPlantName, ProcessingPlantStatus, ProcessingActivity, MinedMaterial, MiningWasteMeasure, WasteDimension |

Source key: **GA** = remapped from the GA EarthResource WFS; **synthetic** = invented test data;
**derived** = computed by the build or mapping (identifiers, links); **unverified** = present, origin
not recorded in this repository.

---

## er:MineralOccurrence

`MineralOccurrence.xml`. WFS layer `er:MineralOccurrence`. The UI's main layer.

| Property | Card. | Mapped | Source | Shown in UI |
|----------|-------|--------|--------|-------------|
| gml:identifier | 1 | ✅ | derived | ✅ Identifier |
| gml:name | 0..* | ✅ | GA | ✅ title |
| gsmlb:observationMethod | 1..* | ✅ | GA | via MappedFeature |
| gsmlb:occurrence → gsmlb:MappedFeature | 0..* | ✅ chained | GA | ✅ Location, accuracy, located by |
| er:composition → EarthResourceMaterial | 1..* | ✅ chained | synthetic | ✅ Composition |
| er:expression / er:form / er:shape (swe:Category) | 0..* | ✅ chained | unverified | ✅ |
| er:sourceReference (cit:CI_Citation) | 0..* | ✅ chained | GA | ✅ Sources |
| er:beginLifespanVersion / er:endLifespanVersion | 0..1 | ✅ | GA | ❌ |
| er:explorationHistory → ExplorationActivity | 0..* | ✅ chained | synthetic | ✅ Exploration history |
| er:parent | 0..1 | ✅ xlink | GA | ✅ Parent link |
| er:child | 0..* | ✅ xlink | derived | ✅ Children (from the index) |
| er:commodityDescription → Commodity | 1..* | ✅ chained | GA | ✅ Commodities, map colour |
| er:type | 1 | ✅ xlink | GA | ✅ Type, map filter |
| er:oreEstimate → OreMeasureObservation | 0..* | ✅ chained | GA (`ama:ReservesAndResources`) | ✅ Ore estimates |
| er:resourceExtraction → MiningActivity | 0..* | ✅ xlink | GA | count only |
| er:classification/MineralDepositModel/mineralDepositType | 0..1 | ✅ xlink | unverified | ✅ Deposit model |
| er:dimension, linearOrientation, planarOrientation | 0..* | ❌ | | |
| er:geneticDescription, er:supergeneModification | 0..* | ❌ | | |

### er:Commodity

| Property | Mapped | Shown |
|----------|--------|-------|
| er:commodity (xlink to CGI commodity-code) | ✅ | ✅ |
| er:commodityRank | ✅ | ✅ (rank 1 = first commodity on the map) |
| er:commodityImportance | ✅ | ❌ |
| er:endUsePotential, er:source | ❌ | |

### er:OreMeasureObservation, er:Reserve, er:Resource, er:CommodityMeasure

| Property | Mapped | Shown |
|----------|--------|-------|
| OreMeasureObservation: classificationMethod, date, sourceReference | ✅ | ✅ header line |
| oreAmount → Reserve / Resource | ✅ | ✅ one column per category (PVR, PBR, MRS, IDR, IFR) |
| Reserve/Resource: ore (swe:Quantity), category | ✅ | ✅ tonnage row |
| Resource: includesReserves | ✅ | parsed, not shown |
| measureDetails → CommodityMeasure: grade, commodityAmount | ✅ | ✅ grade (amount beneath) |
| CommodityMeasure: cutOffGrade | ✅ | ❌ |
| CommodityMeasure: commodityOfInterest (`#gml:id` of a Commodity) | ✅ | used to name the row |
| OreMeasure: dimension, proposedExtractionMethod | ❌ | |

Categories outside the five JORC columns appear under "Combined or other categories".

---

## er:Mine

`Mine.xml`. WFS layer `er:Mine`.

| Property | Card. | Mapped | Source | Shown in UI |
|----------|-------|--------|--------|-------------|
| gml:identifier, gml:name | | ✅ | derived, GA | ✅ |
| er:occurrence → MiningFeatureOccurrence | 0..* | ✅ chained | GA | ✅ Location, accuracy, located by |
| er:sourceReference | 0..* | ✅ | GA | ❌ |
| er:beginLifespanVersion / er:endLifespanVersion | 0..1 | ✅ | GA | ❌ |
| er:mineName → MineName (isPreferred, mineName) | 1..* | ✅ chained | GA | ✅ Names; all names searchable |
| er:status → MineStatus (startDate, endDate, status) | 1..* | ✅ chained, newest first | GA | ✅ Status lines; latest colours the map |
| er:relatedMine | 0..* | ✅ xlink | GA | ✅ Related mines |
| er:relatedActivity → MiningActivity | 0..* | ✅ chained | GA + synthetic | ✅ Mining activities |
| er:relatedPlant → ProcessingPlant | 0..* | ❌ | | |

### er:MiningActivity

`MiningActivity.xml` (layer) and `MiningActivity-chained.xml` (inside Mine).

| Property | Mapped | Source | Shown |
|----------|--------|--------|-------|
| activityDuration | ✅ | GA | ✅ |
| oreProcessed | ✅ | GA | ✅ |
| producedMaterial → Product (product, production, recovery, productMeasure) | ✅ | product type synthetic; amounts unverified | ✅ except recovery |
| producedWaste → MiningWaste (wasteType, storageType, environmentalImpact) | ✅ | synthetic | ✅ |
| miningType | ✅ | synthetic | ✅ |
| associatedMine, deposit | ✅ xlink | derived | ❌ |
| occurrence → MiningFeatureOccurrence | ✅ | GA | map point (layer not clickable) |
| rawMaterial | ❌ | | |

---

## Vocabularies

Classifier values are xlinks to CGI vocabularies under `http://resource.geosciml.org/classifier/cgi/`,
for example:

| Property | Vocabulary path |
|----------|-----------------|
| er:type | `mineral-occurrence-type/` (project, deposit, occurrence, ...) |
| er:commodity | `commodity-code/` (gold, copper, iron-ore, ...) |
| er:status (mine) | `mine-status/` (operating, care-and-maintenance, historic, ...) |
| Reserve/Resource er:category | `reserve-assessment-category/`, `resource-assessment-category/` |

`xlink:title` carries the label, so the UI shows labels without resolving URIs. The map classifies on
the last URI segment (see [static-snapshot.md](static-snapshot.md)).

---

## Gaps worth discussing with the ERML working group

| Gap | Note |
|-----|------|
| ProcessingPlant / ProcessingActivity | Defined in 3.0, not mapped; synthetic plants are not yet published |
| Endowment, TotalProduction, UNFCClassification | No GA source; candidates for synthetic examples |
| MineralSystem | New in 3.0; no source |
| `er:composition` is 1..* | GA has no composition, so every occurrence relies on synthetic material to be schema-valid |
