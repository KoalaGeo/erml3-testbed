import { Component, computed, inject } from '@angular/core';

import { CodeView } from './code-view';
import { TYPE_LABELS } from './config';
import { DataService } from './data.service';
import { arr, terms } from './erml-view';
import { MiningOverview, OccurrenceOverview, SystemOverview } from './overviews';
import { RecordView } from './record-view';
import { RelationGraph } from './relation-graph';
import { InfoTab, StateService } from './state.service';

const TABS: { key: InfoTab; title: string }[] = [
  { key: 'overview', title: 'Overview' },
  { key: 'record', title: 'Full record' },
  { key: 'links', title: 'Linked data' },
  { key: 'gml', title: 'GML' },
  { key: 'json', title: 'JSON' },
];

/** The selected feature: a curated overview, the full record, its links, and its encodings. */
@Component({
  selector: 'app-info-panel',
  imports: [OccurrenceOverview, MiningOverview, SystemOverview, RecordView, RelationGraph, CodeView],
  template: `
    @if (feature(); as f) {
      <header class="info-head">
        <div class="info-nav">
          <button type="button" class="btn" (click)="state.back()" [disabled]="!state.history().length" title="Back">←</button>
          <span class="badge" [attr.data-type]="f.featureType">{{ typeLabel() }}</span>
          <span class="tag syn" title="Invented for the test bed">synthetic</span>
          <span class="spacer"></span>
          <button type="button" class="btn" (click)="state.zoomTo(f.properties.identifier)" title="Show on map">⌖</button>
          <button type="button" class="btn" (click)="state.close()" aria-label="Close">×</button>
        </div>
        <h2>{{ f.properties.name }}</h2>
        <p class="ident">
          <span class="el">gml:identifier</span> <span class="mono">{{ f.properties.identifier }}</span>
          <br /><span class="el">gml:id</span> <span class="mono">{{ f.id }}</span>
          · <span class="el">{{ f.featureType }}</span>
        </p>
        <p class="stats">{{ stats().terms }} vocabulary terms from {{ stats().schemes }} schemes · {{ stats().links }} links to other features</p>
      </header>
      <nav class="tabs" role="tablist">
        @for (t of tabs; track t.key) {
          <button type="button" role="tab" [class.active]="state.infoTab() === t.key" [attr.aria-selected]="state.infoTab() === t.key"
                  (click)="state.infoTab.set(t.key)">{{ t.title }}</button>
        }
      </nav>
      <div class="info-body">
        @switch (state.infoTab()) {
          @case ('overview') {
            @switch (f.featureType) {
              @case ('er:MineralOccurrence') { <app-occurrence-overview [feature]="f" /> }
              @case ('er:MineralSystem') { <app-system-overview [feature]="f" /> }
              @default { <app-mining-overview [feature]="f" /> }
            }
          }
          @case ('record') { <app-record-view [feature]="f" /> }
          @case ('links') {
            <p class="sub">Features joined by ERML association properties (by <span class="el">gml:identifier</span>). Click a node to follow it.</p>
            <app-relation-graph [identifier]="f.properties.identifier" />
          }
          @case ('gml') { <app-code-view [feature]="f" format="gml" /> }
          @case ('json') { <app-code-view [feature]="f" format="json" /> }
        }
      </div>
    } @else {
      <p class="muted">Click a feature on the map, or search, to see its ERML 3.0 record.</p>
    }
  `,
  styles: `:host { display: flex; flex-direction: column; min-height: 100%; }`,
})
export class InfoPanel {
  protected readonly state = inject(StateService);
  private readonly data = inject(DataService);
  protected readonly tabs = TABS;
  protected readonly feature = this.state.selectedFeature;
  protected readonly typeLabel = computed(() => {
    const f = this.feature();
    return f ? TYPE_LABELS[f.featureType] : '';
  });
  protected readonly stats = computed(() => {
    const f = this.feature();
    const data = this.data.data();
    if (!f || !data) return { terms: 0, schemes: 0, links: 0 };
    const hrefs = new Set(terms(f.properties, '').map((t) => t.href));
    const schemes = new Set([...hrefs].map((h) => data.vocab.get(h)?.scheme).filter(Boolean));
    return { terms: hrefs.size, schemes: schemes.size, links: arr(data.links.get(f.properties.identifier)).length };
  });
}
