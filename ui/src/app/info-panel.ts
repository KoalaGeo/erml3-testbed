import { DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';

import { MineInfo, MineralOccurrenceInfo, Qty, Ref } from './models';
import { StateService } from './state.service';
import { WfsService } from './wfs.service';

@Component({
  selector: 'app-info-panel',
  imports: [DecimalPipe],
  template: `
    <div class="head">
      <h2>Information</h2>
      <button type="button" class="link" (click)="state.closeInfo()">Close</button>
    </div>

    @if (state.identifyError(); as err) {
      <p class="status error">{{ err }}</p>
    }

    @if (state.selected(); as hit) {
      @if (state.clickHits().length > 1) {
        <button type="button" class="link back" (click)="state.selected.set(null)">← {{ state.clickHits().length }} features here</button>
      } @else if (state.searchResults()) {
        <button type="button" class="link back" (click)="state.rightPane.set('search')">← Search results</button>
      }

      @if (mo(); as f) {
        <h3>{{ f.name }} <span class="kind">Mineral occurrence</span></h3>
        <dl>
          <dt>Identifier</dt><dd class="uri">{{ f.identifier }}</dd>
          @if (f.type) { <dt>Type</dt><dd>{{ t(f.type) }}</dd> }
          @if (f.depositModel) { <dt>Deposit model</dt><dd>{{ t(f.depositModel) }}</dd> }
          @if (f.expression.length) { <dt>Expression</dt><dd>{{ f.expression.join(', ') }}</dd> }
          @if (f.form.length) { <dt>Form</dt><dd>{{ f.form.join(', ') }}</dd> }
          @if (f.shape.length) { <dt>Shape</dt><dd>{{ f.shape.join(', ') }}</dd> }
          @if (f.parent) { <dt>Parent</dt><dd>{{ t(f.parent) }}</dd> }
          @if (f.lonLat) { <dt>Location</dt><dd>{{ f.lonLat[1] | number: '1.4-4' }}, {{ f.lonLat[0] | number: '1.4-4' }}
            @if (f.positionalAccuracy) { <span class="muted">(± {{ q(f.positionalAccuracy) }})</span> }</dd> }
          @if (f.observationMethod) { <dt>Located by</dt><dd>{{ f.observationMethod }}</dd> }
        </dl>

        <h4>Commodities</h4>
        <table>
          <thead><tr><th>Rank</th><th>Commodity</th></tr></thead>
          <tbody>
            @for (c of f.commodities; track c.gmlId) { <tr><td>{{ c.rank ?? '–' }}</td><td>{{ c.label }}</td></tr> }
          </tbody>
        </table>

        @if (f.estimates.length) {
          <h4>Ore estimates</h4>
          @for (e of f.estimates; track $index) {
            <div class="estimate">
              <div class="est-head">{{ e.date ?? 'undated' }} · {{ t(e.method) }}</div>
              @if (e.source) { <div class="muted small">{{ e.source }}</div> }
              <table>
                <thead><tr><th>Category</th><th class="num">Ore</th><th>Grades</th></tr></thead>
                <tbody>
                  @for (m of e.measures; track $index) {
                    <tr>
                      <td>{{ t(m.category) }} <span class="muted small">({{ m.kind }})</span></td>
                      <td class="num">{{ q(m.ore) }}</td>
                      <td>@for (g of m.grades; track $index) { <div>{{ g.commodity }} {{ q(g.grade) }}@if (g.amount) { <span class="muted"> · {{ q(g.amount) }}</span> }</div> }</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        }

        @if (f.composition.length) {
          <h4>Composition <span class="synthetic">synthetic</span></h4>
          <ul>@for (c of f.composition; track $index) { <li>{{ t(c.role) }}: {{ t(c.lithology) }} @if (c.proportion) { <span class="muted">({{ c.proportion }})</span> }</li> }</ul>
        }
        @if (f.exploration.length) {
          <h4>Exploration history <span class="synthetic">synthetic</span></h4>
          <ul>@for (x of f.exploration; track $index) { <li>{{ x.begin?.slice(0, 4) }}–{{ x.end?.slice(0, 4) }} {{ t(x.type) }} → {{ t(x.result) }}</li> }</ul>
        }
        @if (f.citations.length) {
          <h4>Sources</h4>
          <ul>@for (c of f.citations; track $index) { <li class="small">{{ c }}</li> }</ul>
        }
        @if (f.resourceExtraction.length) {
          <p class="muted small">{{ f.resourceExtraction.length }} mining activit{{ f.resourceExtraction.length === 1 ? 'y' : 'ies' }} extract this resource.</p>
        }
      }

      @if (mine(); as f) {
        <h3>{{ f.name }} <span class="kind mine">Mine</span></h3>
        <dl>
          <dt>Identifier</dt><dd class="uri">{{ f.identifier }}</dd>
          @for (s of f.statuses; track $index) {
            <dt>Status</dt><dd>{{ t(s.status) }}@if (s.startDate) { <span class="muted"> since {{ s.startDate }}</span> }@if (s.endDate) { <span class="muted"> until {{ s.endDate }}</span> }</dd>
          }
          @if (f.names.length > 1) { <dt>Names</dt><dd>@for (n of f.names; track $index) { <div>{{ n.name }}@if (n.preferred) { <span class="muted"> (preferred)</span> }</div> }</dd> }
          @if (f.lonLat) { <dt>Location</dt><dd>{{ f.lonLat[1] | number: '1.4-4' }}, {{ f.lonLat[0] | number: '1.4-4' }}
            @if (f.positionalAccuracy) { <span class="muted">(± {{ q(f.positionalAccuracy) }})</span> }</dd> }
          @if (f.observationMethod) { <dt>Located by</dt><dd>{{ f.observationMethod }}</dd> }
        </dl>

        @if (f.activities.length) {
          <h4>Mining activities</h4>
          @for (a of f.activities; track $index) {
            <div class="estimate">
              <div class="est-head">{{ a.begin ?? '?' }} – {{ a.end ?? '?' }} @if (a.miningType) { · {{ t(a.miningType) }} <span class="synthetic">synthetic</span> }</div>
              @if (a.oreProcessed) { <div>Ore processed: {{ q(a.oreProcessed) }}</div> }
              @for (p of a.products; track $index) {
                <div>Product: {{ t(p.product) }} @if (p.production) { · {{ q(p.production) }} }
                  @for (g of p.grades; track $index) { <span class="muted"> · {{ g.commodity }} {{ q(g.grade) }}</span> }</div>
              }
              @for (w of a.waste; track $index) {
                <div>Waste: {{ t(w.type) }}, {{ t(w.storage) }}, {{ t(w.impact) }} <span class="synthetic">synthetic</span></div>
              }
            </div>
          }
        }
        @if (f.relatedMines.length) {
          <h4>Related mines ({{ f.relatedMines.length }})</h4>
          <ul>@for (r of f.relatedMines; track $index) { <li class="small">{{ t(r) }}</li> }</ul>
        }
      }

      <p class="small"><a [href]="gmlUrl()" target="_blank" rel="noopener">View ERML 3.0 GML</a></p>
    } @else if (state.clickHits().length > 1) {
      <p class="status">{{ state.clickHits().length }} features at this location:</p>
      <ul class="picks">
        @for (hit of state.clickHits(); track hit.typeName + hit.gmlId) {
          <li><button type="button" (click)="state.select(hit)">
            <span class="kind" [class.mine]="hit.typeName === 'er:Mine'">{{ hit.typeName === 'er:Mine' ? 'Mine' : 'Mineral occurrence' }}</span>
            {{ hit.name }}@if (subtype(hit); as st) { <span class="muted small"> · {{ st }}</span> }</button></li>
        }
      </ul>
    } @else if (!state.identifyError()) {
      <p class="status">Nothing here. Click a mine or mineral occurrence on the map.</p>
    }
  `,
  styles: `
    .head { display: flex; justify-content: space-between; align-items: baseline; }
    h2 { margin: 0 0 0.6rem; font-size: 1.05rem; }
    h3 { margin: 0.4rem 0 0.6rem; font-size: 1.05rem; }
    h4 { margin: 1rem 0 0.35rem; font-size: 0.88rem; text-transform: uppercase; letter-spacing: 0.03em; color: var(--muted); }
    .link { background: none; border: 0; color: var(--accent); cursor: pointer; padding: 0; font: inherit; font-size: 0.85rem; }
    .back { display: block; margin-bottom: 0.4rem; }
    .kind { font-size: 0.68rem; font-weight: 600; padding: 0.1rem 0.35rem; border-radius: 3px; background: var(--cgi-purple); color: #fff; vertical-align: middle; }
    .kind.mine { background: var(--cgi-indigo); }
    .synthetic { font-size: 0.62rem; padding: 0.05rem 0.3rem; border-radius: 3px; background: #ece3fb; color: #5b3a99; text-transform: none; letter-spacing: 0; }
    dl { display: grid; grid-template-columns: max-content 1fr; gap: 0.25rem 0.7rem; margin: 0; font-size: 0.85rem; }
    dt { color: var(--muted); }
    dd { margin: 0; }
    .uri { word-break: break-all; font-size: 0.78rem; }
    table { width: 100%; border-collapse: collapse; font-size: 0.8rem; margin-top: 0.3rem; }
    th, td { text-align: left; padding: 0.2rem 0.3rem; border-bottom: 1px solid var(--line); vertical-align: top; }
    th { font-weight: 600; color: var(--muted); }
    .num { text-align: right; white-space: nowrap; }
    .estimate { border: 1px solid var(--line); border-left: 3px solid var(--cgi-lavender); border-radius: 4px; padding: 0.45rem; margin: 0.4rem 0; font-size: 0.82rem; }
    .est-head { font-weight: 600; }
    ul { padding-left: 1.1rem; margin: 0.2rem 0; font-size: 0.84rem; }
    .muted { color: var(--muted); }
    .small { font-size: 0.78rem; }
    .status { font-size: 0.85rem; color: var(--muted); }
    .error { color: var(--error); }
    .picks { list-style: none; padding: 0; }
    .picks button { width: 100%; text-align: left; background: none; border: 0; border-bottom: 1px solid var(--line); padding: 0.45rem 0.2rem; cursor: pointer; font: inherit; font-size: 0.9rem; }
    .picks button:hover { background: var(--hover); }
  `,
})
export class InfoPanel {
  protected readonly state = inject(StateService);
  private readonly wfs = inject(WfsService);

  protected readonly mo = computed(() => {
    const d = this.state.selected()?.detail;
    return d?.kind === 'MineralOccurrence' ? (d as MineralOccurrenceInfo) : null;
  });
  protected readonly mine = computed(() => {
    const d = this.state.selected()?.detail;
    return d?.kind === 'Mine' ? (d as MineInfo) : null;
  });
  protected readonly gmlUrl = computed(() => {
    const hit = this.state.selected();
    return hit ? this.wfs.gmlUrl(hit.typeName, hit.gmlId) : '';
  });

  /** Occurrence type (deposit, mineralized zone, ...) to tell same-named deposits and zones apart. */
  protected subtype(hit: { detail: { kind: string } }): string | undefined {
    const d = hit.detail as MineralOccurrenceInfo;
    return d.kind === 'MineralOccurrence' ? d.type?.title : undefined;
  }

  /** Display text for a vocabulary reference. */
  protected t(r?: Ref): string {
    return r?.title ?? r?.href?.split('/').filter(Boolean).pop() ?? '–';
  }

  protected q(v?: Qty): string {
    if (!v) return '–';
    const n = Math.abs(v.value) >= 1000 ? v.value.toLocaleString('en-AU', { maximumFractionDigits: 0 })
      : v.value.toLocaleString('en-AU', { maximumFractionDigits: 3 });
    return v.uom ? `${n} ${v.uom}` : n;
  }
}
