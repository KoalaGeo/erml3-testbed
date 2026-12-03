<?xml version="1.0" encoding="UTF-8"?>
<!-- er:MineralOccurrence coloured by first commodity: the er:Commodity with er:commodityRank = 1.
     Uses positional er:commodityDescription[1]: the build gives commodities gml:ids that sort by
     rank (commodity.<mo>.<rank>.<code>), and App-Schema chains them in id order. The more direct
     er:Commodity[er:commodityRank=1] predicate works in WFS filters, but GeoServer's WMS style
     check rejects it ("attribute ... not found in the layer"). -->
<StyledLayerDescriptor version="1.0.0"
    xmlns="http://www.opengis.net/sld" xmlns:ogc="http://www.opengis.net/ogc"
    xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:gml="http://www.opengis.net/gml/3.2"
    xmlns:er="http://xmlns.earthresourceml.org/EarthResource/3.0"
    xmlns:gsmlb="http://www.opengis.net/gsml/4.1/GeoSciML-Basic">
  <NamedLayer>
    <Name>er:MineralOccurrence</Name>
    <UserStyle>
      <Name>erml_mineraloccurrence_first_commodity</Name>
      <Title>Mineral occurrences by first commodity</Title>
      <FeatureTypeStyle>
        <Rule>
          <Name>gold</Name><Title>Gold</Title>
          <ogc:Filter><ogc:PropertyIsEqualTo>
            <ogc:PropertyName>er:commodityDescription[1]/er:Commodity/er:commodity/@xlink:href</ogc:PropertyName>
            <ogc:Literal>http://resource.geosciml.org/classifier/cgi/commodity-code/gold</ogc:Literal>
          </ogc:PropertyIsEqualTo></ogc:Filter>
          <PointSymbolizer><Graphic><Mark><WellKnownName>circle</WellKnownName>
            <Fill><CssParameter name="fill">#E6B800</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#5C4A00</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>10</Size></Graphic></PointSymbolizer>
        </Rule>
        <Rule>
          <Name>copper</Name><Title>Copper</Title>
          <ogc:Filter><ogc:PropertyIsEqualTo>
            <ogc:PropertyName>er:commodityDescription[1]/er:Commodity/er:commodity/@xlink:href</ogc:PropertyName>
            <ogc:Literal>http://resource.geosciml.org/classifier/cgi/commodity-code/copper</ogc:Literal>
          </ogc:PropertyIsEqualTo></ogc:Filter>
          <PointSymbolizer><Graphic><Mark><WellKnownName>circle</WellKnownName>
            <Fill><CssParameter name="fill">#E8731A</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#5A2A05</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>10</Size></Graphic></PointSymbolizer>
        </Rule>
        <Rule>
          <Name>iron</Name><Title>Iron / iron ore</Title>
          <ogc:Filter><ogc:Or>
            <ogc:PropertyIsEqualTo>
              <ogc:PropertyName>er:commodityDescription[1]/er:Commodity/er:commodity/@xlink:href</ogc:PropertyName>
              <ogc:Literal>http://resource.geosciml.org/classifier/cgi/commodity-code/iron</ogc:Literal>
            </ogc:PropertyIsEqualTo>
            <ogc:PropertyIsEqualTo>
              <ogc:PropertyName>er:commodityDescription[1]/er:Commodity/er:commodity/@xlink:href</ogc:PropertyName>
              <ogc:Literal>http://resource.geosciml.org/classifier/cgi/commodity-code/iron-ore</ogc:Literal>
            </ogc:PropertyIsEqualTo>
          </ogc:Or></ogc:Filter>
          <PointSymbolizer><Graphic><Mark><WellKnownName>circle</WellKnownName>
            <Fill><CssParameter name="fill">#C62828</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#4A0E0E</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>10</Size></Graphic></PointSymbolizer>
        </Rule>
        <Rule>
          <Name>silver</Name><Title>Silver</Title>
          <ogc:Filter><ogc:PropertyIsEqualTo>
            <ogc:PropertyName>er:commodityDescription[1]/er:Commodity/er:commodity/@xlink:href</ogc:PropertyName>
            <ogc:Literal>http://resource.geosciml.org/classifier/cgi/commodity-code/silver</ogc:Literal>
          </ogc:PropertyIsEqualTo></ogc:Filter>
          <PointSymbolizer><Graphic><Mark><WellKnownName>circle</WellKnownName>
            <Fill><CssParameter name="fill">#B8BCC2</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#3D4148</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>10</Size></Graphic></PointSymbolizer>
        </Rule>
        <Rule>
          <Name>nickel</Name><Title>Nickel</Title>
          <ogc:Filter><ogc:PropertyIsEqualTo>
            <ogc:PropertyName>er:commodityDescription[1]/er:Commodity/er:commodity/@xlink:href</ogc:PropertyName>
            <ogc:Literal>http://resource.geosciml.org/classifier/cgi/commodity-code/nickel</ogc:Literal>
          </ogc:PropertyIsEqualTo></ogc:Filter>
          <PointSymbolizer><Graphic><Mark><WellKnownName>circle</WellKnownName>
            <Fill><CssParameter name="fill">#2E8B57</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#0F3320</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>10</Size></Graphic></PointSymbolizer>
        </Rule>
        <Rule>
          <Name>cobalt</Name><Title>Cobalt</Title>
          <ogc:Filter><ogc:PropertyIsEqualTo>
            <ogc:PropertyName>er:commodityDescription[1]/er:Commodity/er:commodity/@xlink:href</ogc:PropertyName>
            <ogc:Literal>http://resource.geosciml.org/classifier/cgi/commodity-code/cobalt</ogc:Literal>
          </ogc:PropertyIsEqualTo></ogc:Filter>
          <PointSymbolizer><Graphic><Mark><WellKnownName>circle</WellKnownName>
            <Fill><CssParameter name="fill">#1F4FB4</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#0A1A3D</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>10</Size></Graphic></PointSymbolizer>
        </Rule>
        <Rule>
          <Name>lead-zinc</Name><Title>Lead / zinc</Title>
          <ogc:Filter><ogc:Or>
            <ogc:PropertyIsEqualTo>
              <ogc:PropertyName>er:commodityDescription[1]/er:Commodity/er:commodity/@xlink:href</ogc:PropertyName>
              <ogc:Literal>http://resource.geosciml.org/classifier/cgi/commodity-code/lead</ogc:Literal>
            </ogc:PropertyIsEqualTo>
            <ogc:PropertyIsEqualTo>
              <ogc:PropertyName>er:commodityDescription[1]/er:Commodity/er:commodity/@xlink:href</ogc:PropertyName>
              <ogc:Literal>http://resource.geosciml.org/classifier/cgi/commodity-code/zinc</ogc:Literal>
            </ogc:PropertyIsEqualTo>
          </ogc:Or></ogc:Filter>
          <PointSymbolizer><Graphic><Mark><WellKnownName>circle</WellKnownName>
            <Fill><CssParameter name="fill">#5B8DB8</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#1C3348</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>10</Size></Graphic></PointSymbolizer>
        </Rule>
        <Rule>
          <Name>uranium</Name><Title>Uranium</Title>
          <ogc:Filter><ogc:PropertyIsEqualTo>
            <ogc:PropertyName>er:commodityDescription[1]/er:Commodity/er:commodity/@xlink:href</ogc:PropertyName>
            <ogc:Literal>http://resource.geosciml.org/classifier/cgi/commodity-code/uranium</ogc:Literal>
          </ogc:PropertyIsEqualTo></ogc:Filter>
          <PointSymbolizer><Graphic><Mark><WellKnownName>circle</WellKnownName>
            <Fill><CssParameter name="fill">#9ACD32</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#34460F</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>10</Size></Graphic></PointSymbolizer>
        </Rule>
        <Rule>
          <Name>manganese</Name><Title>Manganese</Title>
          <ogc:Filter><ogc:Or>
            <ogc:PropertyIsEqualTo>
              <ogc:PropertyName>er:commodityDescription[1]/er:Commodity/er:commodity/@xlink:href</ogc:PropertyName>
              <ogc:Literal>http://resource.geosciml.org/classifier/cgi/commodity-code/manganese</ogc:Literal>
            </ogc:PropertyIsEqualTo>
            <ogc:PropertyIsEqualTo>
              <ogc:PropertyName>er:commodityDescription[1]/er:Commodity/er:commodity/@xlink:href</ogc:PropertyName>
              <ogc:Literal>http://resource.geosciml.org/classifier/cgi/commodity-code/manganese-ore</ogc:Literal>
            </ogc:PropertyIsEqualTo>
          </ogc:Or></ogc:Filter>
          <PointSymbolizer><Graphic><Mark><WellKnownName>circle</WellKnownName>
            <Fill><CssParameter name="fill">#7E57C2</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#2B1A4A</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>10</Size></Graphic></PointSymbolizer>
        </Rule>
        <Rule>
          <Name>other</Name><Title>Other commodity</Title>
          <ElseFilter/>
          <PointSymbolizer><Graphic><Mark><WellKnownName>circle</WellKnownName>
            <Fill><CssParameter name="fill">#6B6B6B</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#1E1E1E</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>8</Size></Graphic></PointSymbolizer>
        </Rule>
      </FeatureTypeStyle>
      <FeatureTypeStyle>
        <Rule>
          <Name>name-labels</Name>
          <MaxScaleDenominator>250000</MaxScaleDenominator>
          <TextSymbolizer>
            <Label><ogc:PropertyName>gml:name</ogc:PropertyName></Label>
            <Font>
              <CssParameter name="font-family">SansSerif</CssParameter>
              <CssParameter name="font-size">12</CssParameter>
              <CssParameter name="font-weight">bold</CssParameter>
            </Font>
            <LabelPlacement>
              <PointPlacement>
                <AnchorPoint><AnchorPointX>0</AnchorPointX><AnchorPointY>0.5</AnchorPointY></AnchorPoint>
                <Displacement><DisplacementX>9</DisplacementX><DisplacementY>0</DisplacementY></Displacement>
              </PointPlacement>
            </LabelPlacement>
            <Halo>
              <Radius>2</Radius>
              <Fill><CssParameter name="fill">#ffffff</CssParameter></Fill>
            </Halo>
            <Fill><CssParameter name="fill">#222222</CssParameter></Fill>
          </TextSymbolizer>
          <VendorOption name="inclusion">mapOnly</VendorOption>
        </Rule>
      </FeatureTypeStyle>
    </UserStyle>
  </NamedLayer>
</StyledLayerDescriptor>
