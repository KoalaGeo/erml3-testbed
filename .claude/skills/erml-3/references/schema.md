# ERML 3.0 RC Schema Summary

Extracted from `geoserver_data/www/schemas/erml-3.0/` (`earthresourceml.xsd` includes `mine.xsd` and
`mineralOccurrence.xsd`). Cardinality is `[min..max]`. ✓ = published by this test bed (see the
coverage doc for detail and sources).

## mineralOccurrence.xsd

### er:EarthResource (abstract) ← gsmlb:GeologicFeature

| Property | Card. | Type | ✓ |
|----------|-------|------|---|
| composition | 1..* | er:EarthResourceMaterial | ✓ synthetic |
| dimension | 0..1 | er:EarthResourceDimension | |
| expression | 0..* | swe:Category | ✓ |
| form | 0..* | swe:Category | ✓ |
| linearOrientation | 0..* | gsmlb:GSML_LinearOrientation | |
| planarOrientation | 0..* | gsmlb:GSML_PlanarOrientation | |
| shape | 0..* | swe:Category | ✓ |
| sourceReference | 0..* | cit:CI_Citation | ✓ |
| beginLifespanVersion / endLifespanVersion | 0..1 | | ✓ |
| explorationHistory | 0..* | er:ExplorationActivity | ✓ synthetic |
| parent | 0..1 | er:EarthResource (by reference) | ✓ |
| child | 0..* | er:EarthResource | ✓ |
| commodityDescription | 1..* | er:Commodity | ✓ |

Inherited from GeoSciML Basic: `gsmlb:occurrence` (MappedFeature ✓), `gsmlb:observationMethod` ✓, etc.

### er:MineralOccurrence ← er:EarthResource

| Property | Card. | Type | ✓ |
|----------|-------|------|---|
| type | 1..1 | reference (mineral-occurrence-type) | ✓ |
| geneticDescription | 0..1 | er:MineralSystem | |
| oreEstimate | 0..* | er:OreMeasureObservation | ✓ |
| resourceExtraction | 0..* | er:MiningActivity | ✓ |
| classification | 0..1 | er:MineralDepositModel | ✓ |
| supergeneModification | 0..* | er:SupergeneProcess | |

### Other classes

| Class | Base | Properties |
|-------|------|------------|
| er:Commodity | gml:AbstractFeature | commodity 1, commodityImportance 0..1, commodityRank 0..1, endUsePotential 0..*, source 0..1 |
| er:CommodityMeasure | AbstractMember | commodityAmount 0..1, cutOffGrade 0..1, grade 0..1 (swe:Quantity); commodityOfInterest 1 |
| er:EarthResourceDimension | AbstractMember | area, depth, depthOfCover, length, width (0..1 GSML_QuantityRange) |
| er:EarthResourceMaterial | AbstractMember | earthResourceMaterialRole 1, material 1 (gsmlb:EarthMaterial), proportion 0..1 (swe:QuantityRange) |
| er:ExplorationActivity | gml:AbstractFeature | activityType 1, activityDuration 1 (TimePeriod), explorationResult 0..*, sourceReference 0..* |
| er:MineralDepositModel | | mineralDepositType 0..* |
| er:MineralSystem | gml:AbstractFeature | associationType 1 (swe:Category), resultantResource 0..* |
| er:OreMeasure (abstract) | AbstractMember | ore 1 (swe:Quantity), dimension 0..1, proposedExtractionMethod 0..1, measureDetails 1..* (CommodityMeasure) |
| er:Reserve | OreMeasure | category 1 (reserve-assessment-category) |
| er:Resource | OreMeasure | category 1 (resource-assessment-category), includesReserves 0..1 |
| er:Endowment | OreMeasure | includesReserves 0..1, includesResources 0..1 |
| er:TotalProduction | OreMeasure | |
| er:UNFCClassification | OreMeasure | category 1 |
| er:OreMeasureObservation | gml:AbstractFeature | classificationMethod 1, date 0..1 (TimeInstant), oreAmount 1..* (OreMeasure), sourceReference 0..* |
| er:ProductCommodityMeasure | AbstractMember | grade 1, sourceCommodity 1 |
| er:SupergeneProcess | AbstractMember | type 1, material 0..*, depth 0..1 |

## mine.xsd

### er:MiningFeature (abstract) ← gml:AbstractFeature

| Property | Card. | Type |
|----------|-------|------|
| occurrence | 0..* | er:MiningFeatureOccurrence (✓ on Mine) |
| sourceReference | 0..* | cit:CI_Citation (✓ on Mine) |
| beginLifespanVersion / endLifespanVersion | 0..1 | (✓ on Mine) |

### Classes

| Class | Base | Properties | ✓ |
|-------|------|------------|---|
| er:Mine | MiningFeature | mineName 1..* (MineName), status 1..* (MineStatus), relatedMine 0..*, relatedActivity 0..* (MiningActivity), relatedPlant 0..* | ✓ (not relatedPlant) |
| er:MineName | | isPreferred 1, mineName 1 | ✓ |
| er:MineStatus | | startDate 1, endDate 0..1, status 1 (mine-status) | ✓ |
| er:MiningFeatureOccurrence | gml:AbstractFeature | observationMethod 0..*, positionalAccuracy 0..1, resolutionRepresentativeFraction 0..1, specification 1, shape 1 | ✓ |
| er:ProductionActivity (abstract) | MiningFeature | activityDuration 1, oreProcessed 0..1, producedWaste 0..*, producedMaterial 0..* (Product) | |
| er:MiningActivity | ProductionActivity | miningType 0..*, rawMaterial 0..* (MinedMaterial), associatedMine 1, deposit 1 | ✓ |
| er:ProcessingActivity | ProductionActivity | processingType 0..*, associatedPlant 1, feedMaterial 0..*, feedProduct 0..* | |
| er:ProcessingPlant | MiningFeature | processingPlantName 1..*, status 1..*, relatedActivity 0..*, relatedMine 1..* | |
| er:ProcessingPlantName / er:ProcessingPlantStatus | | as MineName / MineStatus | |
| er:Product | gml:AbstractFeature | product 1, sourceReference 0..*, productMeasure 0..* (ProductCommodityMeasure), production 0..1, recovery 0..1 | ✓ |
| er:MinedMaterial | AbstractMember | material 1, minedMaterialRole 1, proportion 0..1 | |
| er:MiningWaste | MiningFeature | wasteType 1, material 0..*, environmentalImpact 0..*, storageType 0..*, miningWasteAmount 0..1 | ✓ synthetic |
| er:MiningWasteMeasure | AbstractMember | miningWasteClassificationMethod 1, date, sourceReference, waste 1, dimension, measureDetails 1..*, amountEstimationMethod, compositionEstimationMethod, proposedExtractionMethod | |
| er:WasteDimension | AbstractMember | area, volume, density | |

## Imports

GeoSciML Basic 4.1, SWE Common 2.0, GML 3.2.1, GML 3.3 extended encoding rules, ISO 19115-3 `cit`.
These are fetched from `schemas.opengis.net` and `schemas.isotc211.org` when validating.
