import { Component, computed, inject } from '@angular/core';

import { SCHEMA_PATH, TYPE_LABELS } from './config';
import { DataService } from './data.service';
import { DATA_FILES, FEATURE_TYPES, VOCABULARY_FILE } from './erml-schema';

/** What the test bed is, how the standard is used, where the vocabularies come from, and downloads. */
@Component({
  selector: 'app-about-panel',
  template: `
    <h2>About the test bed</h2>
    <p>A working example of the <a href="https://earthresourceml.org/" target="_blank" rel="noopener">EarthResourceML</a> 3.0
      release candidate: a fully attributed set of mineral occurrences, mines, processing plants, their activities and
      mineral systems, published as static files and read by this page. No server, database or API key is involved.</p>

    <h3>How the standard is used</h3>
    <ol class="steps">
      <li><strong>ERML JSON.</strong> One GeoJSON file per feature type; property names are the ERML element names, values are
        typed (terms, quantities, ranges, periods, nested objects).</li>
      <li><strong>ERML 3.0 GML.</strong> The page writes each feature as GML in the browser (open a feature, then <em>GML</em>).
        Every feature validates against the ERML 3.0 XSDs in CI.</li>
      <li><strong>Vocabularies.</strong> Every coded value is a URI: CGI and ERML vocabularies, the ICS chart (ages, colours,
        12 languages, <span class="el">skos:exactMatch</span> to stratigraphy.org), and test bed vocabularies only where no
        community one exists (tagged <span class="tag syn">synthetic</span>).</li>
      <li><strong>Linked features.</strong> Deposits, mining activities, mines, plants and mineral systems refer to each other by
        <span class="el">gml:identifier</span>, in both directions where ERML has an inverse property.</li>
    </ol>

    @if (stats(); as s) {
      <h3>The dataset</h3>
      <table class="grid">
        @for (t of s.types; track t.type) {
          <tr><td>{{ t.label }}</td><td class="mono">{{ t.count }}</td><td><a [href]="t.url" download>{{ t.file }}</a></td></tr>
        }
        <tr><td>Identified objects (gml:id)</td><td class="mono">{{ s.objects }}</td><td></td></tr>
        <tr><td>Distinct vocabulary terms used</td><td class="mono">{{ s.terms }}</td><td><a [href]="vocabUrl" download>{{ vocabFile }}</a></td></tr>
        <tr><td>ERML 3.0 schema</td><td></td><td><a [href]="schemaUrl" target="_blank" rel="noopener">earthresourceml.xsd</a></td></tr>
      </table>

      <h3>Sources and licences</h3>
      <table class="grid">
        @for (src of s.sources; track src.id) {
          <tr>
            <td><a [href]="src.url" target="_blank" rel="noopener">{{ src.title }}</a><br /><small class="muted">{{ src.publisher }}</small></td>
            <td>{{ src.licence }}</td>
            <td>@if (src.retrieved.startsWith('http')) { <a [href]="src.retrieved" target="_blank" rel="noopener">source</a> } @else { <code>{{ src.retrieved }}</code> }</td>
          </tr>
        }
      </table>
    }

    <h3>Honest data</h3>
    <p class="note">Names, places, figures and identifiers (under <code>example.org</code>) are invented by
      <code>tools/generate-data.mjs</code>. Vocabulary terms are real. Map tiles © OpenStreetMap contributors.</p>
  `,
})
export class AboutPanel {
  private readonly dataService = inject(DataService);
  protected readonly vocabFile = VOCABULARY_FILE;
  protected readonly vocabUrl = this.dataService.dataUrl(VOCABULARY_FILE);
  protected readonly schemaUrl = this.dataService.url(SCHEMA_PATH);

  protected readonly stats = computed(() => {
    const data = this.dataService.data();
    if (!data) return null;
    return {
      types: FEATURE_TYPES.map((type) => ({
        type, label: TYPE_LABELS[type], count: data.ofType(type).length, file: DATA_FILES[type], url: this.dataService.dataUrl(DATA_FILES[type]),
      })),
      objects: data.objects,
      terms: data.usage.size,
      sources: data.vocab.sources,
    };
  });
}
