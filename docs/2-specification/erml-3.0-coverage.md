# ERML 3.0 Coverage

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> Which ERML 3.0 classes and properties the dataset fills, and how often. Generated from the class
> table (`ui/src/app/erml-schema.ts`) and the data; the same numbers appear in the UI's
> *ERML model* pane.

---

## Summary

| | |
|---|---|
| Classes in the class table | 35, all populated |
| Properties in the class table | 167, of which 152 are filled at least once |
| Identified objects (`gml:id`) | 5454 |
| Vocabulary terms used | 313, from 34 schemes |

The class table lists the properties of each class in XSD sequence order, inherited ones first. It
covers the ERML 3.0 RC classes the dataset needs, plus the GeoSciML Basic (`gsmlb:MappedFeature`,
`gsmlb:GeologicEvent`, `gsmlb:RockMaterial`, orientations) and SWE Common types they use.

| Area | Classes |
|------|---------|
| Earth resources | MineralOccurrence, Commodity, EarthResourceMaterial, EarthResourceDimension, ExplorationActivity, MineralDepositModel, SupergeneProcess, MineralSystem |
| Resource estimates | OreMeasureObservation, Reserve, Resource, Endowment, TotalProduction, UNFCClassification, CommodityMeasure |
| Mining features | Mine, MineName, MineStatus, MiningActivity, MiningFeatureOccurrence, ProcessingPlant, ProcessingPlantName, ProcessingActivity, MinedMaterial, MiningWaste, MiningWasteMeasure, WasteDimension, Product, ProductCommodityMeasure |
| GeoSciML Basic | MappedFeature, GeologicEvent, NumericAgeRange, RockMaterial, GSML_LinearOrientation, GSML_PlanarOrientation |

## Left empty

| Property | Why |
|----------|-----|
| `gsmlb:descriptiveOrientation` | Numeric azimuth and dip are given instead |
| `er:dimension` on ore measures | Dimensions are given once on the occurrence |
| `er:proposedExtractionMethod` on resources, endowment, production and UNFC | Given on reserves only |
| `er:occurrence` and `er:sourceReference` on MiningWaste | The owning activity carries the location; waste measures cite their survey |
| `er:sourceReference` on mining and processing activities, and on Product | Mines, plants, estimates and waste measures carry the citations |

⚠️ marks properties whose values come from a test bed vocabulary ([vocabularies.md](vocabularies.md)).
"Filled" counts instances of the class that have the property.

## Classes
### er:MineralOccurrence (449)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| gsmlb:observationMethod | category | 0..* | 449 of 449 |
| gsmlb:occurrence | MappedFeature | 0..* | 449 of 449 |
| gsmlb:purpose | string | 0..1 | 449 of 449 |
| gsmlb:geologicHistory | GeologicEvent | 0..* | 449 of 449 |
| er:composition | EarthResourceMaterial | 1..* | 449 of 449 |
| er:dimension | EarthResourceDimension | 0..1 | 165 of 449 |
| er:expression | category | 0..* | 413 of 449 |
| er:form | category | 0..* | 261 of 449 |
| er:linearOrientation | GSML_LinearOrientation | 0..* | 37 of 449 |
| er:planarOrientation | GSML_PlanarOrientation | 0..* | 126 of 449 |
| er:shape | category | 0..* | 165 of 449 |
| er:sourceReference | citation | 0..* | 449 of 449 |
| er:explorationHistory | ExplorationActivity | 0..* | 449 of 449 |
| er:parent | link → er:MineralOccurrence | 0..1 | 129 of 449 |
| er:child | link → er:MineralOccurrence | 0..* | 36 of 449 |
| er:commodityDescription | Commodity | 1..* | 449 of 449 |
| er:type | term | 1..1 | 449 of 449 |
| er:geneticDescription | link → er:MineralSystem | 0..1 | 279 of 449 |
| er:oreEstimate | OreMeasureObservation | 0..* | 175 of 449 |
| er:resourceExtraction | link → er:MiningActivity | 0..* | 96 of 449 |
| er:classification | MineralDepositModel | 0..1 | 378 of 449 |
| er:supergeneModification | SupergeneProcess | 0..* | 82 of 449 |

### gsmlb:MappedFeature (449)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| gsmlb:observationMethod | category | 0..* | 449 of 449 |
| gsmlb:positionalAccuracy | quantity | 0..1 | 449 of 449 |
| gsmlb:mappingFrame | term | 0..1 | 449 of 449 |

### gsmlb:GeologicEvent (980)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| gsmlb:eventProcess | term | 0..* | 980 of 980 |
| gsmlb:numericAge | NumericAgeRange | 0..1 | 980 of 980 |
| gsmlb:olderNamedAge | term | 0..1 | 980 of 980 |
| gsmlb:youngerNamedAge | term | 0..1 | 980 of 980 |
| gsmlb:eventEnvironment | category | 0..* | 980 of 980 |

### gsmlb:NumericAgeRange (980)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| gsmlb:olderBoundDate | quantity | 0..1 | 980 of 980 |
| gsmlb:youngerBoundDate | quantity | 0..1 | 980 of 980 |

### er:EarthResourceMaterial (1055)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:earthResourceMaterialRole | term | 1..1 | 1055 of 1055 |
| er:material | RockMaterial | 1..1 | 1055 of 1055 |
| er:proportion | range | 0..1 | 543 of 1055 |

### gsmlb:RockMaterial (1533)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| gsmlb:lithology | term | 0..1 | 1533 of 1533 |

### er:EarthResourceDimension (165)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:area | gsmlRange | 0..1 | 165 of 165 |
| er:depth | gsmlRange | 0..1 | 165 of 165 |
| er:depthOfCover | gsmlRange | 0..1 | 64 of 165 |
| er:length | gsmlRange | 0..1 | 165 of 165 |
| er:width | gsmlRange | 0..1 | 165 of 165 |

### gsmlb:GSML_LinearOrientation (37)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| gsmlb:determinationMethod | term | 0..1 | 37 of 37 |
| gsmlb:descriptiveOrientation | string | 0..1 | 37 of 37 |
| gsmlb:plunge | range | 0..1 | 37 of 37 |
| gsmlb:trend | range | 0..1 | 37 of 37 |

### gsmlb:GSML_PlanarOrientation (126)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| gsmlb:determinationMethod | term | 0..1 | 126 of 126 |
| gsmlb:descriptiveOrientation | string | 0..1 | 0 of 126 |
| gsmlb:convention | term | 0..1 | 126 of 126 |
| gsmlb:azimuth | range | 0..1 | 126 of 126 |
| gsmlb:dip | range | 0..1 | 126 of 126 |
| gsmlb:polarity | term | 0..1 | 126 of 126 |

### er:ExplorationActivity (1553)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:activityType | term | 1..1 | 1553 of 1553 |
| er:activityDuration | period | 1..1 | 1553 of 1553 |
| er:explorationResult | term | 0..* | 1553 of 1553 |
| er:sourceReference | citation | 0..* | 513 of 1553 |

### er:Commodity (727)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:commodity | term | 1..1 | 727 of 727 |
| er:commodityImportance ⚠️ | term | 0..1 | 727 of 727 |
| er:commodityRank | integer | 0..1 | 727 of 727 |
| er:endUsePotential | term | 0..* | 727 of 727 |

### er:OreMeasureObservation (365)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:classificationMethod | term | 1..1 | 365 of 365 |
| er:date | instant | 0..1 | 365 of 365 |
| er:oreAmount | Reserve / Resource / Endowment / TotalProduction / UNFCClassification | 1..* | 365 of 365 |
| er:sourceReference | citation | 0..* | 365 of 365 |

### er:Reserve (476)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:ore | quantity | 1..1 | 476 of 476 |
| er:dimension | EarthResourceDimension | 0..1 | 0 of 476 |
| er:proposedExtractionMethod | category | 0..1 | 476 of 476 |
| er:measureDetails | CommodityMeasure | 1..* | 476 of 476 |
| er:category | term | 1..1 | 476 of 476 |

### er:Resource (822)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:ore | quantity | 1..1 | 822 of 822 |
| er:dimension | EarthResourceDimension | 0..1 | 0 of 822 |
| er:proposedExtractionMethod | category | 0..1 | 0 of 822 |
| er:measureDetails | CommodityMeasure | 1..* | 822 of 822 |
| er:category | term | 1..1 | 822 of 822 |
| er:includesReserves | boolean | 0..1 | 822 of 822 |

### er:Endowment (17)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:ore | quantity | 1..1 | 17 of 17 |
| er:dimension | EarthResourceDimension | 0..1 | 0 of 17 |
| er:proposedExtractionMethod | category | 0..1 | 0 of 17 |
| er:measureDetails | CommodityMeasure | 1..* | 17 of 17 |
| er:includesReserves | boolean | 0..1 | 17 of 17 |
| er:includesResources | boolean | 0..1 | 17 of 17 |

### er:TotalProduction (96)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:ore | quantity | 1..1 | 96 of 96 |
| er:dimension | EarthResourceDimension | 0..1 | 0 of 96 |
| er:proposedExtractionMethod | category | 0..1 | 0 of 96 |
| er:measureDetails | CommodityMeasure | 1..* | 96 of 96 |

### er:UNFCClassification (50)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:ore | quantity | 1..1 | 50 of 50 |
| er:dimension | EarthResourceDimension | 0..1 | 0 of 50 |
| er:proposedExtractionMethod | category | 0..1 | 0 of 50 |
| er:measureDetails | CommodityMeasure | 1..* | 50 of 50 |
| er:category | term | 1..1 | 50 of 50 |

### er:CommodityMeasure (2603)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:commodityAmount | quantity | 0..1 | 2442 of 2603 |
| er:cutOffGrade | quantity | 0..1 | 442 of 2603 |
| er:grade | quantity | 0..1 | 2486 of 2603 |
| er:commodityOfInterest | local | 1..1 | 2603 of 2603 |

### er:MineralDepositModel (378)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:mineralDepositType ⚠️ | term | 0..* | 378 of 378 |

### er:SupergeneProcess (82)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:type | term | 1..1 | 82 of 82 |
| er:material | RockMaterial | 0..* | 82 of 82 |
| er:depth | range | 0..1 | 82 of 82 |

### er:MineralSystem (21)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:associationType ⚠️ | category | 1..1 | 21 of 21 |
| er:resultantResource | link → er:MineralOccurrence | 0..* | 21 of 21 |

### er:Mine (88)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:occurrence | MiningFeatureOccurrence | 0..* | 88 of 88 |
| er:sourceReference | citation | 0..* | 88 of 88 |
| er:mineName | MineName | 1..* | 88 of 88 |
| er:status | MineStatus | 1..* | 88 of 88 |
| er:relatedMine | link → er:Mine | 0..* | 32 of 88 |
| er:relatedActivity | link → er:MiningActivity | 0..* | 85 of 88 |
| er:relatedPlant | link → er:ProcessingPlant | 0..* | 62 of 88 |

### er:MiningFeatureOccurrence (300)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:observationMethod | category | 0..* | 300 of 300 |
| er:positionalAccuracy | quantity | 0..1 | 300 of 300 |

### er:MineName (147)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:isPreferred | boolean | 1..1 | 147 of 147 |
| er:mineName | string | 1..1 | 147 of 147 |

### er:MineStatus (193)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:startDate | instant | 1..1 | 193 of 193 |
| er:endDate | instant | 0..1 | 105 of 193 |
| er:status | term | 1..1 | 193 of 193 |

### er:MiningActivity (96)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:occurrence | MiningFeatureOccurrence | 0..* | 96 of 96 |
| er:sourceReference | citation | 0..* | 0 of 96 |
| er:activityDuration | period | 1..1 | 96 of 96 |
| er:oreProcessed | quantity | 0..1 | 96 of 96 |
| er:producedWaste | MiningWaste | 0..* | 73 of 96 |
| er:producedMaterial | Product | 0..* | 96 of 96 |
| er:miningType | term | 0..* | 96 of 96 |
| er:rawMaterial | MinedMaterial | 0..* | 96 of 96 |
| er:associatedMine | link → er:Mine | 1..1 | 96 of 96 |
| er:deposit | link → er:MineralOccurrence | 1..1 | 96 of 96 |

### er:ProcessingPlant (58)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:occurrence | MiningFeatureOccurrence | 0..* | 58 of 58 |
| er:sourceReference | citation | 0..* | 58 of 58 |
| er:processingPlantName | ProcessingPlantName | 1..* | 58 of 58 |
| er:status | term | 1..* | 58 of 58 |
| er:relatedActivity | link → er:ProcessingActivity | 0..* | 58 of 58 |
| er:relatedMine | link → er:Mine | 1..* | 58 of 58 |

### er:ProcessingPlantName (82)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:isPreferred | boolean | 1..1 | 82 of 82 |
| er:processingPlantName | string | 1..1 | 82 of 82 |

### er:ProcessingActivity (58)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:occurrence | MiningFeatureOccurrence | 0..* | 58 of 58 |
| er:sourceReference | citation | 0..* | 0 of 58 |
| er:activityDuration | period | 1..1 | 58 of 58 |
| er:oreProcessed | quantity | 0..1 | 58 of 58 |
| er:producedWaste | MiningWaste | 0..* | 58 of 58 |
| er:producedMaterial | Product | 0..* | 58 of 58 |
| er:processingType | term | 0..* | 58 of 58 |
| er:associatedPlant | link → er:ProcessingPlant | 1..1 | 58 of 58 |
| er:feedMaterial | MinedMaterial | 0..* | 58 of 58 |

### er:MinedMaterial (265)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:material | RockMaterial | 1..1 | 265 of 265 |
| er:minedMaterialRole | term | 1..1 | 265 of 265 |
| er:proportion | range | 0..1 | 219 of 265 |

### er:MiningWaste (131)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:occurrence | MiningFeatureOccurrence | 0..* | 0 of 131 |
| er:sourceReference | citation | 0..* | 0 of 131 |
| er:wasteType ⚠️ | term | 1..1 | 131 of 131 |
| er:material | RockMaterial | 0..* | 131 of 131 |
| er:environmentalImpact | term | 0..* | 131 of 131 |
| er:storageType | term | 0..* | 131 of 131 |
| er:miningWasteAmount | MiningWasteMeasure | 0..1 | 70 of 131 |

### er:MiningWasteMeasure (70)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:miningWasteClassificationMethod | term | 1..1 | 70 of 70 |
| er:date | instant | 0..1 | 70 of 70 |
| er:sourceReference | citation | 0..* | 70 of 70 |
| er:waste | quantity | 1..1 | 70 of 70 |
| er:dimension | WasteDimension | 0..1 | 70 of 70 |
| er:measureDetails | CommodityMeasure | 1..* | 70 of 70 |
| er:proposedExtractionMethod | category | 0..1 | 12 of 70 |

### er:WasteDimension (70)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:area | gsmlRange | 0..1 | 70 of 70 |
| er:volume | gsmlRange | 0..1 | 70 of 70 |
| er:density | gsmlRange | 0..1 | 70 of 70 |

### er:Product (179)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:product ⚠️ | term | 1..1 | 179 of 179 |
| er:sourceReference | citation | 0..* | 0 of 179 |
| er:productMeasure | ProductCommodityMeasure | 0..* | 166 of 179 |
| er:production | quantity | 0..1 | 179 of 179 |
| er:recovery | quantity | 0..1 | 106 of 179 |

### er:ProductCommodityMeasure (166)
| Property | Kind | Card. | Filled |
|---|---|---|---|
| er:grade | quantity | 1..1 | 166 of 166 |
| er:sourceCommodity | term | 1..1 | 166 of 166 |

