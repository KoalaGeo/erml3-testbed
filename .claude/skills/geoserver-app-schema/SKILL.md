---
name: geoserver-app-schema
description: >-
  Add, change or debug the GeoServer App-Schema mappings that publish the GeoPackage as ERML 3.0, and
  test them with WFS 2.0 requests. Use when editing geoserver_data/app-schema-mappings/*.xml, adding a
  property or chained type, chasing missing or wrong values in WFS output, building or running the
  GeoServer WAR, or writing WFS GetFeature/DescribeFeatureType requests.
---

# GeoServer App-Schema

GeoServer 3.0.2 with App-Schema maps GeoPackage tables to ERML 3.0 complex features.

## When to Use

- Adding or changing an ERML property in a mapping
- A value is missing, duplicated or wrong in WFS output
- Building the WAR or running GeoServer locally
- Writing test requests (by featureId, BBOX, filter, paging)

## Quick Reference

| Task | Where / how |
|------|-------------|
| Mapping for a layer | `geoserver_data/app-schema-mappings/<Type>.xml` |
| Same type nested in another | `<Type>-chained.xml`, `mappingName` e.g. `Commodity_chained` |
| GeoPackage path | `${erml.gpkg}` in `geoserver_data/app-schema.properties` (absolute; set yours, don't commit it) |
| Layer config | `geoserver_data/workspaces/er/<Type>/` |
| Build | `mvn -f geoserver/pom.xml clean package` |
| Run | `tools/run_geoserver.sh` → `http://127.0.0.1:8088/geoserver` |
| Reload a mapping | Restart GeoServer |

### Mapping patterns

```xml
<!-- nested, many per parent -->
<AttributeMapping>
  <targetAttribute>er:commodityDescription</targetAttribute>
  <sourceExpression>
    <OCQL>id</OCQL>
    <linkElement>Commodity_chained</linkElement>
    <linkField>FEATURE_LINK</linkField>
  </sourceExpression>
  <isMultiple>true</isMultiple>
</AttributeMapping>

<!-- by reference -->
<AttributeMapping>
  <targetAttribute>er:type</targetAttribute>
  <ClientProperty><name>xlink:href</name><value>type_uri</value></ClientProperty>
  <ClientProperty><name>xlink:title</name><value>type_label</value></ClientProperty>
</AttributeMapping>

<!-- only when present -->
<sourceExpression><OCQL>if_then_else(isNull(col), Expression.NIL, col)</OCQL></sourceExpression>

<!-- mandatory but unknown -->
<ClientProperty><name>xsi:nil</name><value>if_then_else(isNull(start_date), 'true', Expression.NIL)</value></ClientProperty>
<ClientProperty><name>nilReason</name><value>if_then_else(isNull(start_date), 'unknown', Expression.NIL)</value></ClientProperty>
```

A child mapping sets `<targetAttribute>FEATURE_LINK</targetAttribute>` (or `FEATURE_LINK[2]` for a
second link) to the parent key column.

### Test requests

Always add `srsName=EPSG:4283`: lon/lat order, and the only form for which BBOX filters work here.

```
/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=er:MineralOccurrence&featureId=mineraloccurrence.577352&srsName=EPSG:4283
/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=er:Mine&resultType=hits
/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=er:Mine&count=5&startIndex=0&srsName=EPSG:4283
/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=er:Mine&BBOX=121,-32,122,-31,EPSG:4283&srsName=EPSG:4283
/geoserver/ows?service=WFS&version=2.0.0&request=DescribeFeatureType&typeNames=er:MineralOccurrence
```

## Rules

1. **Never invent GeoPackage tables or columns.** The mappings are the only record of the schema;
   reuse columns they already reference, or ask for the GeoPackage.
2. The mapping headers name `tools/write_mappings.py`, which isn't committed. Edit the XML directly.
3. Repeating properties need `isMultiple`; without it App-Schema keeps one value.
4. Keep `gml:id`s deterministic: the commodity ids sort by rank, and the SLD's positional
   `er:commodityDescription[1]` relies on it.
5. After a mapping change: restart, check one feature by `featureId`, re-export the snapshot, commit
   `ui/public/data` with the mapping, and update `docs/2-specification/erml-3.0-coverage.md`.
6. Put new GeoServer quirks in `docs/5-technical/known-issues.md`.

## Loading Files

| File | When to read |
|------|--------------|
| `docs/5-technical/geoserver-app-schema.md` | Layout, published types, patterns, schema location |
| `docs/5-technical/known-issues.md` | BBOX/srsName, SLD predicate limits, paging |
| `docs/5-technical/local-development.md` | Prerequisites, runtime layout, GeoPackage paths |
| `geoserver_data/app-schema-mappings/MineralOccurrence.xml` | The richest example of every pattern |
| `.claude/skills/erml-3/references/schema.md` | What the target schema allows |
