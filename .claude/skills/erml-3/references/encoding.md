# ERML 3.0 Encoding in This Test Bed

How GeoServer App-Schema writes ERML 3.0 here. Examples come from the sample snapshot
(`ui/public/data/gml/MineralOccurrence/mineraloccurrence.9000002.xml`); real data has the same shape.

## Feature skeleton

```xml
<er:MineralOccurrence gml:id="mineraloccurrence.9000002">
  <gml:identifier codeSpace="http://www.ietf.org/rfc/rfc2616">http://example.org/.../mineraloccurrence/9000002</gml:identifier>
  <gml:name>Alpha Deposit</gml:name>
  <gsmlb:occurrence>
    <gsmlb:MappedFeature gml:id="mappedfeature.9000002">
      <gsmlb:observationMethod><swe:Category><swe:identifier>…</swe:identifier><swe:label>GPS</swe:label></swe:Category></gsmlb:observationMethod>
      <gsmlb:positionalAccuracy><swe:Quantity><swe:uom code="m"/><swe:value>50</swe:value></swe:Quantity></gsmlb:positionalAccuracy>
      <gsmlb:shape><gml:Point srsName="EPSG:4283"><gml:pos>121.7036 -31.2571</gml:pos></gml:Point></gsmlb:shape>
      <gsmlb:specification xlink:href="…/mineraloccurrence/9000002"/>
    </gsmlb:MappedFeature>
  </gsmlb:occurrence>
  …
</er:MineralOccurrence>
```

- `gml:id` is `<type>.<source id>`; nested ids extend it (`commodity.9000002.1.Au`).
- `gml:identifier` is `http://example.org/erml3-test/id/<type>/<local id>`, for real and synthetic
  features alike, so it is never mistaken for a GA identifier. Mappings build it from the id
  (`strReplace(id, '[.]', '/', true)`).
- `gml:pos` is lon lat because requests use `srsName=EPSG:4283`.

## By-reference classifiers

```xml
<er:type xlink:href="http://resource.geosciml.org/classifier/cgi/mineral-occurrence-type/deposit" xlink:title="deposit"/>
```

| Property | Vocabulary (CGI, `http://resource.geosciml.org/classifier/cgi/`) |
|----------|---------------------------------------------------------------|
| `er:MineralOccurrence/er:type` | `mineral-occurrence-type/` |
| `er:Commodity/er:commodity` | `commodity-code/` |
| `er:MineStatus/er:status` | `mine-status/` |
| `er:Reserve/er:category` | `reserve-assessment-category/` |
| `er:Resource/er:category` | `resource-assessment-category/` |
| `er:OreMeasureObservation/er:classificationMethod` | `classification-method-used/` |
| `er:EarthResourceMaterial/er:earthResourceMaterialRole` | `earth-resource-material-role/` |

Other classifiers take their href from GeoPackage columns; open a feature to see what they hold. The
map and the export classify on the **slug**, the last URI segment (`deposit`, `gold`, `operating`).

## Commodities and ore estimates

```xml
<er:commodityDescription>
  <er:Commodity gml:id="commodity.9000002.1.Au">
    <er:commodity xlink:href="…/commodity-code/gold" xlink:title="Gold"/>
    <er:commodityRank>1</er:commodityRank>
  </er:Commodity>
</er:commodityDescription>
<er:oreEstimate>
  <er:OreMeasureObservation gml:id="oremeasureobservation.9000002.2024">
    <er:classificationMethod xlink:href="…/classification-method-used/jorc" xlink:title="JORC"/>
    <er:date><gml:TimeInstant><gml:timePosition>2024-06-30</gml:timePosition></gml:TimeInstant></er:date>
    <er:oreAmount>
      <er:Reserve>
        <er:ore><swe:Quantity><swe:uom code="Mt"/><swe:value>1.2</swe:value></swe:Quantity></er:ore>
        <er:measureDetails>
          <er:CommodityMeasure>
            <er:commodityAmount><swe:Quantity><swe:uom code="koz"/><swe:value>85</swe:value></swe:Quantity></er:commodityAmount>
            <er:grade><swe:Quantity><swe:uom code="g/t"/><swe:value>2.2</swe:value></swe:Quantity></er:grade>
            <er:commodityOfInterest xlink:href="#commodity.9000002.1.Au"/>
          </er:CommodityMeasure>
        </er:measureDetails>
        <er:category xlink:href="…/reserve-assessment-category/proved-ore-reserves" xlink:title="proved ore reserves"/>
      </er:Reserve>
    </er:oreAmount>
  </er:OreMeasureObservation>
</er:oreEstimate>
```

- "First commodity" means the `er:Commodity` with the lowest `er:commodityRank` (ties: document order).
- The UI's ore table columns are category abbreviations: PVR proved, PBR probable, MRS measured, IDR
  indicated, IFR inferred.

## Links between features

| Property | href holds | Navigable in the UI |
|----------|-----------|---------------------|
| `er:parent`, `er:child` | target's `gml:identifier` | yes |
| `er:resourceExtraction` | MiningActivity `gml:identifier` | counted |
| `er:relatedMine`, `er:associatedMine`, `er:deposit` | GeoPackage column values | text only |

## Nil and missing values

| Case | Encoding |
|------|----------|
| Optional value absent | element omitted (`Expression.NIL` in the mapping) |
| Mandatory date unknown | `xsi:nil="true" nilReason="unknown"` |
| Mandatory term unknown | `xlink:href="http://www.opengis.net/def/nil/OGC/0/missing"` |
| Unknown period end | `gml:endPosition indeterminatePosition="unknown"` |

## Synthetic content

GA's ERML 2.0 service has no composition, exploration history, mining type, waste or product types.
These are synthetic in the GeoPackage and marked `synthetic` in the UI. See
`docs/2-specification/data-sources.md`.
