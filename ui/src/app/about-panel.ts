import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';

import { TYPE_LABELS } from './config';
import { DataService } from './data.service';

@Component({
  selector: 'app-about-panel',
  imports: [DatePipe, DecimalPipe],
  template: `
    <h2>About</h2>
    <p>
      A test bed for the <strong>EarthResourceML 3.0</strong> release candidate. GeoServer App-Schema
      publishes ERML 3.0 from a small GeoPackage; this site is a static snapshot of that WFS 2.0 output,
      drawn with MapLibre. Every detail you see is parsed from the ERML 3.0 GML document of the feature.
    </p>

    <h3>Data</h3>
    <p>
      Mineral occurrences (including deposit zones), mines and mining activities published by the
      Geoscience Australia EarthResource WFS (ERML 2.0, © Geoscience Australia, CC BY 4.0), remapped to
      ERML 3.0. Reserves come from GA's <code>ama:ReservesAndResources</code>.
    </p>
    <p>
      <strong>Synthetic content</strong> is added for parts of ERML 3.0 GA cannot supply: rock composition,
      exploration history, mining type, product type, mining waste and processing plants. It is
      invented test data, not GA data, and is tagged <span class="synthetic">synthetic</span> in the panel.
    </p>
    <p>
      Identifiers are minted under <code>http://example.org/erml3-test/id/</code> so they are never
      mistaken for GA records.
    </p>

    <h3>Snapshot</h3>
    @if (data.snapshot.value(); as snapshot) {
      @if (snapshot.manifest.sample) {
        <p class="warn">This is the <strong>sample fixture</strong> (tools/fixtures), not the published dataset.</p>
      }
      <dl>
        <dt>Exported</dt><dd>{{ snapshot.manifest.generated | date: 'medium' }}</dd>
        @for (entry of counts(snapshot.manifest.layers); track entry.typeName) {
          <dt>{{ entry.label }}</dt><dd>{{ entry.count | number }}</dd>
        }
      </dl>
      <ul class="links">
        <li><a [href]="data.url('manifest.json')" target="_blank" rel="noopener">manifest.json</a></li>
        @for (entry of counts(snapshot.manifest.layers); track entry.typeName) {
          <li><a [href]="data.url(entry.geojson)" target="_blank" rel="noopener">{{ entry.geojson }}</a></li>
        }
        <li><a [href]="data.url(snapshot.manifest.schema)" target="_blank" rel="noopener">ERML 3.0 schema (as published)</a></li>
      </ul>
    } @else if (data.snapshot.isLoading()) {
      <p>Loading…</p>
    } @else {
      <p>No snapshot loaded.</p>
    }

    <h3>Using the map</h3>
    <ul>
      <li>Toggle layers and see legends under <em>Layers</em>.</li>
      <li>Click a point to see its ERML 3.0 content on the right, and <em>View ERML 3.0 GML</em> for the document itself.</li>
      <li>Use <em>Search</em> to find occurrences and mines by name.</li>
      <li>Open a project to list its child deposits; <em>Toggle only these children</em> filters the map to them.</li>
    </ul>

    <h3>Live services</h3>
    <p>
      The snapshot has no WFS or WMS. Run GeoServer locally (see the repository README) for the live
      WFS 2.0 and WMS endpoints the snapshot was taken from.
    </p>
    <ul class="links">
      <li><a href="https://github.com/KoalaGeo/erml3-testbed" target="_blank" rel="noopener">Source and documentation</a></li>
      <li><a href="https://earthresourceml.org/" target="_blank" rel="noopener">EarthResourceML</a></li>
    </ul>
  `,
  styles: `
    h2 { margin: 0 0 0.75rem; font-size: 1.05rem; }
    h3 { margin: 1.1rem 0 0.4rem; font-size: 0.92rem; }
    p, li { font-size: 0.86rem; line-height: 1.45; }
    ul { padding-left: 1.1rem; margin: 0.3rem 0; }
    code { font-size: 0.8rem; }
    dl { display: grid; grid-template-columns: max-content 1fr; gap: 0.15rem 0.7rem; margin: 0.3rem 0; font-size: 0.84rem; }
    dt { color: var(--muted); }
    dd { margin: 0; }
    .warn { background: #fff4d6; border-left: 3px solid #e0a800; padding: 0.35rem 0.5rem; }
    .synthetic { font-size: 0.7rem; padding: 0.05rem 0.3rem; border-radius: 3px; background: #ece3fb; color: #5b3a99; }
  `,
})
export class AboutPanel {
  protected readonly data = inject(DataService);

  protected counts(layers: Record<string, { geojson: string; count: number }>) {
    return Object.entries(layers).map(([typeName, layer]) => ({
      typeName,
      label: TYPE_LABELS[typeName as keyof typeof TYPE_LABELS] ?? typeName,
      count: layer.count,
      geojson: layer.geojson,
    }));
  }
}
