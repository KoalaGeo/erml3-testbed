<?xml version="1.0" encoding="UTF-8"?>
<!-- er:Mine coloured by its most recent status: er:status[1]. The build orders a mine's
     er:MineStatus rows newest first (minestatus.<mine>.1 is the latest), so the first status
     in document order is the most recent. -->
<StyledLayerDescriptor version="1.0.0"
    xmlns="http://www.opengis.net/sld" xmlns:ogc="http://www.opengis.net/ogc"
    xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:gml="http://www.opengis.net/gml/3.2"
    xmlns:er="http://xmlns.earthresourceml.org/EarthResource/3.0">
  <NamedLayer>
    <Name>er:Mine</Name>
    <UserStyle>
      <Name>erml_mine_status</Name>
      <Title>Mines by most recent status</Title>
      <FeatureTypeStyle>
        <Rule>
          <Name>operating</Name><Title>Operating</Title>
          <ogc:Filter><ogc:Or>
            <ogc:PropertyIsEqualTo><ogc:PropertyName>er:status[1]/er:MineStatus/er:status/@xlink:href</ogc:PropertyName><ogc:Literal>http://resource.geosciml.org/classifier/cgi/mine-status/operating</ogc:Literal></ogc:PropertyIsEqualTo>
            <ogc:PropertyIsEqualTo><ogc:PropertyName>er:status[1]/er:MineStatus/er:status/@xlink:href</ogc:PropertyName><ogc:Literal>http://resource.geosciml.org/classifier/cgi/mine-status/operating-continuously</ogc:Literal></ogc:PropertyIsEqualTo>
            <ogc:PropertyIsEqualTo><ogc:PropertyName>er:status[1]/er:MineStatus/er:status/@xlink:href</ogc:PropertyName><ogc:Literal>http://resource.geosciml.org/classifier/cgi/mine-status/operating-intermittently</ogc:Literal></ogc:PropertyIsEqualTo>
          </ogc:Or></ogc:Filter>
          <PointSymbolizer><Graphic><Mark><WellKnownName>square</WellKnownName>
            <Fill><CssParameter name="fill">#2E9E44</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#0E3A17</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>16</Size></Graphic></PointSymbolizer>
        </Rule>
        <Rule>
          <Name>development</Name><Title>Under development / construction</Title>
          <ogc:Filter><ogc:Or>
            <ogc:PropertyIsEqualTo><ogc:PropertyName>er:status[1]/er:MineStatus/er:status/@xlink:href</ogc:PropertyName><ogc:Literal>http://resource.geosciml.org/classifier/cgi/mine-status/under-development</ogc:Literal></ogc:PropertyIsEqualTo>
            <ogc:PropertyIsEqualTo><ogc:PropertyName>er:status[1]/er:MineStatus/er:status/@xlink:href</ogc:PropertyName><ogc:Literal>http://resource.geosciml.org/classifier/cgi/mine-status/construction</ogc:Literal></ogc:PropertyIsEqualTo>
          </ogc:Or></ogc:Filter>
          <PointSymbolizer><Graphic><Mark><WellKnownName>square</WellKnownName>
            <Fill><CssParameter name="fill">#9CCC65</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#33461F</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>16</Size></Graphic></PointSymbolizer>
        </Rule>
        <Rule>
          <Name>feasibility</Name><Title>Feasibility / pending approval</Title>
          <ogc:Filter><ogc:Or>
            <ogc:PropertyIsEqualTo><ogc:PropertyName>er:status[1]/er:MineStatus/er:status/@xlink:href</ogc:PropertyName><ogc:Literal>http://resource.geosciml.org/classifier/cgi/mine-status/feasibility</ogc:Literal></ogc:PropertyIsEqualTo>
            <ogc:PropertyIsEqualTo><ogc:PropertyName>er:status[1]/er:MineStatus/er:status/@xlink:href</ogc:PropertyName><ogc:Literal>http://resource.geosciml.org/classifier/cgi/mine-status/pending-approval</ogc:Literal></ogc:PropertyIsEqualTo>
          </ogc:Or></ogc:Filter>
          <PointSymbolizer><Graphic><Mark><WellKnownName>square</WellKnownName>
            <Fill><CssParameter name="fill">#3B82F6</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#102A55</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>16</Size></Graphic></PointSymbolizer>
        </Rule>
        <Rule>
          <Name>care-and-maintenance</Name><Title>Care and maintenance / not operating</Title>
          <ogc:Filter><ogc:Or>
            <ogc:PropertyIsEqualTo><ogc:PropertyName>er:status[1]/er:MineStatus/er:status/@xlink:href</ogc:PropertyName><ogc:Literal>http://resource.geosciml.org/classifier/cgi/mine-status/care-and-maintenance</ogc:Literal></ogc:PropertyIsEqualTo>
            <ogc:PropertyIsEqualTo><ogc:PropertyName>er:status[1]/er:MineStatus/er:status/@xlink:href</ogc:PropertyName><ogc:Literal>http://resource.geosciml.org/classifier/cgi/mine-status/not-operating</ogc:Literal></ogc:PropertyIsEqualTo>
            <ogc:PropertyIsEqualTo><ogc:PropertyName>er:status[1]/er:MineStatus/er:status/@xlink:href</ogc:PropertyName><ogc:Literal>http://resource.geosciml.org/classifier/cgi/mine-status/retention</ogc:Literal></ogc:PropertyIsEqualTo>
          </ogc:Or></ogc:Filter>
          <PointSymbolizer><Graphic><Mark><WellKnownName>square</WellKnownName>
            <Fill><CssParameter name="fill">#F59E0B</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#5A3A04</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>16</Size></Graphic></PointSymbolizer>
        </Rule>
        <Rule>
          <Name>closed</Name><Title>Closed / abandoned</Title>
          <ogc:Filter><ogc:Or>
            <ogc:PropertyIsEqualTo><ogc:PropertyName>er:status[1]/er:MineStatus/er:status/@xlink:href</ogc:PropertyName><ogc:Literal>http://resource.geosciml.org/classifier/cgi/mine-status/closed</ogc:Literal></ogc:PropertyIsEqualTo>
            <ogc:PropertyIsEqualTo><ogc:PropertyName>er:status[1]/er:MineStatus/er:status/@xlink:href</ogc:PropertyName><ogc:Literal>http://resource.geosciml.org/classifier/cgi/mine-status/abandoned</ogc:Literal></ogc:PropertyIsEqualTo>
          </ogc:Or></ogc:Filter>
          <PointSymbolizer><Graphic><Mark><WellKnownName>square</WellKnownName>
            <Fill><CssParameter name="fill">#D7263D</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#4D0A13</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>16</Size></Graphic></PointSymbolizer>
        </Rule>
        <Rule>
          <Name>historic</Name><Title>Historic</Title>
          <ogc:Filter><ogc:PropertyIsEqualTo><ogc:PropertyName>er:status[1]/er:MineStatus/er:status/@xlink:href</ogc:PropertyName><ogc:Literal>http://resource.geosciml.org/classifier/cgi/mine-status/historic</ogc:Literal></ogc:PropertyIsEqualTo></ogc:Filter>
          <PointSymbolizer><Graphic><Mark><WellKnownName>square</WellKnownName>
            <Fill><CssParameter name="fill">#8D6E63</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#2E211C</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>15</Size></Graphic></PointSymbolizer>
        </Rule>
        <Rule>
          <Name>other</Name><Title>Other / unknown status</Title>
          <ElseFilter/>
          <PointSymbolizer><Graphic><Mark><WellKnownName>square</WellKnownName>
            <Fill><CssParameter name="fill">#9E9E9E</CssParameter></Fill>
            <Stroke><CssParameter name="stroke">#2A2A2A</CssParameter><CssParameter name="stroke-width">0.8</CssParameter></Stroke>
          </Mark><Size>14</Size></Graphic></PointSymbolizer>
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
