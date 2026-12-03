import { Component } from '@angular/core';

import { GEOSERVER } from './config';

@Component({
  selector: 'app-about-panel',
  template: `
    <h2>About</h2>
    <p>
      A test bed for the <strong>EarthResourceML 3.0</strong> release candidate, served by GeoServer
      App-Schema (WFS 2.0 / WMS) from a small GeoPackage.
    </p>

    <h3>Data</h3>
    <p>
      Every mineral occurrence (13,330, including deposit zones), mine (2,021) and mining activity (520)
      published by the Geoscience Australia EarthResource WFS (ERML 2.0, © Geoscience Australia,
      CC BY 4.0), remapped to ERML 3.0. Reserves come from GA's <code>ama:ReservesAndResources</code>.
    </p>
    <p>
      <strong>Synthetic content</strong> is added for parts of ERML 3.0 GA cannot supply: rock composition,
      exploration history, mining type, product type, mining waste and processing plants. It is
      invented test data, not GA data.
    </p>
    <p>
      Identifiers are minted under <code>http://example.org/erml3-test/id/</code> so they are never
      mistaken for GA records.
    </p>

    <h3>Using the map</h3>
    <ul>
      <li>Toggle layers and see legends under <em>Layers</em>.</li>
      <li>Click a point to see its ERML 3.0 content on the right.</li>
      <li>Use <em>Search</em> to find occurrences and mines by name.</li>
    </ul>

    <h3>Services</h3>
    <ul class="links">
      <li><a [href]="gs + '/ows?service=WFS&version=2.0.0&request=GetCapabilities'" target="_blank" rel="noopener">WFS 2.0 capabilities</a></li>
      <li><a [href]="gs + '/wms?service=WMS&version=1.3.0&request=GetCapabilities'" target="_blank" rel="noopener">WMS 1.3.0 capabilities</a></li>
      <li><a [href]="gs + '/www/schemas/erml-3.0/earthresourceml.xsd'" target="_blank" rel="noopener">ERML 3.0 schema (as served)</a></li>
      <li><a href="https://cgi-iugs.org/earthresourceml-3.0/" target="_blank" rel="noopener">ERML 3.0 (CGI-IUGS)</a></li>
    </ul>

    <h3>Known limitations</h3>
    <ul>
      <li>WFS BBOX filters only return results with <code>srsName=EPSG:4283</code> (lon/lat) output, due to a
        GeoTools issue with App-Schema over GeoPackage. This UI always requests that form.</li>
      <li>WMS GetFeatureInfo returns nothing for these layers; clicks are answered with WFS instead.</li>
    </ul>
  `,
  styles: `
    h2 { margin: 0 0 0.75rem; font-size: 1.05rem; }
    h3 { margin: 1.1rem 0 0.4rem; font-size: 0.92rem; }
    p, li { font-size: 0.86rem; line-height: 1.45; }
    ul { padding-left: 1.1rem; margin: 0.3rem 0; }
    code { font-size: 0.8rem; }
  `,
})
export class AboutPanel {
  protected readonly gs = GEOSERVER;
}
