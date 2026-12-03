# SLD → MapLibre

How the GeoServer SLDs in `geoserver_data/styles/` are expressed in `ui/src/app/config.ts` and
`map-style.ts`.

## Concepts

| SLD | MapLibre |
|-----|----------|
| `<Rule>` with `PropertyIsEqualTo` on a vocabulary URI | One `SymbolClass`; its `values` are URI slugs |
| `<Or>` of several URIs | Several slugs in `values` |
| `<ElseFilter>` | The class with `values: []` (fallback in the `match`) |
| `PropertyName` path (`er:commodityDescription[1]/er:Commodity/er:commodity/@xlink:href`) | A flat GeoJSON property written by the export from the same path |
| `<Mark><WellKnownName>circle</WellKnownName>` | `circle` layer: `circle-color`, `circle-stroke-color`, `circle-radius` = size / 2 |
| `<Mark><WellKnownName>square</WellKnownName>` | `symbol` layer with `icon-image` = canvas square per class |
| `<Size>` | `size` in px (diameter or side) |
| `<Fill>` / `<Stroke>` | `fill`, `stroke` |
| `stroke-width` (0.8 in every rule) | `circle-stroke-width: 0.8`; drawn into the square images |
| Layer-level `<Filter>` (projects and deposits) | Layer `filter` (`occurrenceFilter()`), toggleable in the UI |
| `GetLegendGraphic` | `layers-panel.ts` legend from the same classes |

## Example

SLD rule:

```xml
<Rule>
  <Title>Gold</Title>
  <ogc:Filter><ogc:PropertyIsEqualTo>
    <ogc:PropertyName>er:commodityDescription[1]/er:Commodity/er:commodity/@xlink:href</ogc:PropertyName>
    <ogc:Literal>http://resource.geosciml.org/classifier/cgi/commodity-code/gold</ogc:Literal>
  </ogc:PropertyIsEqualTo></ogc:Filter>
  <PointSymbolizer><Graphic><Mark><WellKnownName>circle</WellKnownName>
    <Fill><CssParameter name="fill">#E6B800</CssParameter></Fill>
    <Stroke><CssParameter name="stroke">#5C4A00</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
  </Mark><Size>10</Size></Graphic></PointSymbolizer>
</Rule>
```

`config.ts`:

```ts
{ key: 'gold', title: 'Gold', values: ['gold'], fill: '#E6B800', stroke: '#5C4A00', size: 10 }
```

## Checklist for a change

1. Edit the SLD rule (URIs) and the matching class (slugs, colours, size).
2. If the rule reads a new property path, add the property to the export summary
   (`tools/export_static.py`), its test, and `static-snapshot.md`, then re-export.
3. Check the legend in the Layers pane and a feature of each class on the map.
4. Rule order: MapLibre `match` takes the first matching value; keep each slug in exactly one class.
