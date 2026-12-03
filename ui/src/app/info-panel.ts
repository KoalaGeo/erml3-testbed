import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, resource, signal } from '@angular/core';

import { staleOperatingEnd } from './config';
import { FeatureHit, MineInfo, MineralOccurrenceInfo, OreMeasureInfo, Qty, Ref } from './models';
import { ResourceAnalysis } from './resource-analysis';
import { StateService } from './state.service';
import { WfsService } from './wfs.service';

const ORE_CATEGORIES = [
  { code: 'PVR', label: 'Proved', slug: 'proved-ore-reserves' },
  { code: 'PBR', label: 'Probable', slug: 'probable-ore-reserves' },
  { code: 'MRS', label: 'Measured', slug: 'measured-mineral-resource' },
  { code: 'IDR', label: 'Indicated', slug: 'indicated-mineral-resource' },
  { code: 'IFR', label: 'Inferred', slug: 'inferred-mineral-resource' },
];

function categorySlug(measure: OreMeasureInfo): string | undefined {
  return measure.category?.href?.split('/').pop() ??
    measure.category?.title?.trim().toLowerCase().replace(/\s+/g, '-');
}

@Component({
  selector: 'app-info-panel',
  imports: [DecimalPipe, ResourceAnalysis],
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
          @if (commodityNames(); as names) { <dt>Commodities</dt><dd>{{ names }}</dd> }
          @if (f.depositModel) { <dt>Deposit model</dt><dd>{{ t(f.depositModel) }}</dd> }
          @if (f.expression.length) { <dt>Expression</dt><dd>{{ f.expression.join(', ') }}</dd> }
          @if (f.form.length) { <dt>Form</dt><dd>{{ f.form.join(', ') }}</dd> }
          @if (f.shape.length) { <dt>Shape</dt><dd>{{ f.shape.join(', ') }}</dd> }
          @if (f.parent; as parent) {
            <dt>Parent</dt>
            <dd>
              @if (parent.href; as href) {
                <button type="button" class="link parent-link" [disabled]="loadingParent()" (click)="openParent(href)">
                  {{ t(parent) }}
                </button>
              } @else {
                {{ t(parent) }}
              }
              @if (loadingParent()) { <span role="status"> Loading parent…</span> }
              @if (parentError(); as error) { <div class="error" role="status">{{ error }}</div> }
            </dd>
          }
          @if (mineLink.hasValue() && mineLink.value(); as link) {
            <dt>Mine</dt>
            <dd>
              <button type="button" class="link parent-link" [disabled]="loadingMine()" (click)="openMine(link.identifier)">
                {{ link.name ?? link.identifier }}
              </button>
              @if (link.status) { <span class="status-chip" [attr.data-status]="statusSlug(link.status)">{{ t(link.status) }}</span> }
              @if (staleEnd(link.status?.href, link.endDate); as end) {
                <div class="stale" role="note">⚠ GA gives an end date of {{ end }}, so this status may be out of date</div>
              }
              @if (link.via !== f.identifier) { <div class="muted small">via {{ link.viaName ?? link.via }}</div> }
              @if (loadingMine()) { <span role="status"> Loading mine…</span> }
              @if (mineError(); as error) { <div class="error" role="status">{{ error }}</div> }
            </dd>
          }
          @if (f.lonLat) { <dt>Location</dt><dd>{{ f.lonLat[1] | number: '1.4-4' }}, {{ f.lonLat[0] | number: '1.4-4' }}
            @if (f.positionalAccuracy) { <span class="muted">(± {{ q(f.positionalAccuracy) }})</span> }</dd> }
          @if (f.observationMethod) { <dt>Located by</dt><dd>{{ f.observationMethod }}</dd> }
        </dl>

        <p><button type="button" class="analyse" (click)="analysisOccurrence.set(f)">Analyse Resources</button></p>
        @if (analysisOccurrence(); as occurrence) {
          <app-resource-analysis [occurrence]="occurrence" (closed)="analysisOccurrence.set(null)" />
        }

        @if (state.loadingChild()) { <p role="status">Loading child details…</p> }
        @if (state.childError(); as error) { <p class="error" role="status">{{ error }}</p> }
        @if (state.childChoices().length) {
          <h4>Children at this location</h4>
          <ul class="picks">
            @for (child of state.childChoices(); track child.identifier) {
              <li><button type="button" (click)="state.openChild(child)">{{ child.name }}</button></li>
            }
          </ul>
        }
        @if (childOccurrences.isLoading()) {
          <p class="status" role="status">Loading child occurrences…</p>
        } @else if (childOccurrences.error()) {
          <p class="status error" role="status">
            Could not load child occurrences.
            <button type="button" class="link" (click)="childOccurrences.reload()">Retry</button>
          </p>
        }
        @if (state.isolatedFamily(); as family) {
          @if (family.parent.gmlId !== hit.gmlId) {
            <p class="status">
              Map filtered to {{ family.parent.name }} and its children.
              <button type="button" class="link parent-link" (click)="state.toggleChildrenOnly()">Show all map layers</button>
            </p>
          }
        }
        @if (childOccurrences.hasValue() && childOccurrences.value().length) {
          <div class="children-heading">
            <h4>Children</h4>
            @if (!state.isolatedFamily() || state.isolatedFamily()?.parent?.gmlId === hit.gmlId) {
              <button type="button" class="link parent-link" [attr.aria-pressed]="!!state.isolatedFamily()"
                (click)="state.toggleChildrenOnly()">Toggle only these children</button>
            }
          </div>
          <ul class="picks">
            @for (child of childOccurrences.value(); track child.identifier) {
              <li><button type="button" (click)="state.openChild(child)">
                @if (child.type) {
                  <span class="kind">{{ t(child.type) }}</span>
                }
                {{ child.name }}
              </button></li>
            }
          </ul>
        }

        @if (f.estimates.length) {
          <h4>Ore estimates</h4>
          @for (entry of oreTables(); track $index) {
            <div class="estimate">
              <div class="est-head">{{ entry.estimate.date ?? 'undated' }} · {{ t(entry.estimate.method) }}</div>
              @if (entry.estimate.source) { <div class="muted small">{{ entry.estimate.source }}</div> }
              @if (entry.columns.length) {
              <div class="ore-scroll">
                <table class="ore-table" aria-label="Ore estimate by category">
                  <thead><tr>
                    <th scope="col">Measure</th>
                    @for (column of entry.columns; track column.code) {
                      <th scope="col" class="num"><abbr [title]="column.label" [attr.aria-label]="column.label">{{ column.code }}</abbr></th>
                    }
                  </tr></thead>
                  <tbody>
                    <tr>
                      <th scope="row">Tonnage</th>
                      @for (column of entry.columns; track column.code) {
                        <td class="num">
                          @for (measure of column.measures; track $index) { <div>{{ q(measure.ore) }}</div> }
                          @empty { <span class="muted">–</span> }
                        </td>
                      }
                    </tr>
                    @for (row of entry.commodities; track row.name) {
                      <tr>
                        <th scope="row">{{ row.name }}</th>
                        @for (cell of row.cells; track $index) {
                          <td class="num">
                            @for (grade of cell; track $index) {
                              <div>
                                @if (grade.grade) { {{ q(grade.grade) }} }
                                @if (grade.amount) { <div class="muted small">{{ q(grade.amount) }}</div> }
                                @if (!grade.grade && !grade.amount) { <span class="muted">–</span> }
                              </div>
                            } @empty { <span class="muted">–</span> }
                          </td>
                        }
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              }
              @if (entry.other.length) {
                <div class="muted small combined-label">Combined or other categories</div>
                <table aria-label="Combined or other ore estimate categories">
                  <thead><tr><th scope="col">Category</th><th scope="col" class="num">Tonnage</th><th scope="col">Grades</th></tr></thead>
                  <tbody>
                    @for (measure of entry.other; track $index) {
                      <tr>
                        <th scope="row">{{ t(measure.category) }}</th>
                        <td class="num">{{ q(measure.ore) }}</td>
                        <td>
                          @for (grade of measure.grades; track $index) {
                            <div>{{ grade.commodity }} {{ q(grade.grade) }} @if (grade.amount) { <span class="muted">· {{ q(grade.amount) }}</span> }</div>
                          }
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              }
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
            <dt>Status</dt>
            <dd>
              @if (staleEnd(s.status?.href, s.endDate); as end) {
                {{ t(s.status) }}@if (s.startDate) { <span class="muted"> since {{ s.startDate }}</span> }
                <div class="stale" role="note">⚠ GA reports this mine as operating, but gives an end date of {{ end }}: the status or the date is out of date</div>
              } @else {
                {{ t(s.status) }}@if (s.startDate) { <span class="muted"> since {{ s.startDate }}</span> }@if (s.endDate) { <span class="muted"> until {{ s.endDate }}</span> }
              }
            </dd>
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
            @if (hit.detail.kind === 'Mine') {
              <span class="kind mine">Mine</span>
            } @else if (hit.detail.kind === 'MineralOccurrence' && hit.detail.type) {
              <span class="kind">{{ t(hit.detail.type) }}</span>
            }
            {{ hit.name }}</button></li>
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
    .analyse { font: inherit; background: var(--cgi-purple); color: white; border: 0; border-radius: 4px; padding: .4rem .65rem; cursor: pointer; }
    .parent-link { text-decoration: underline; }
    .status-chip { display: inline-block; margin-left: 0.4rem; font-size: 0.7rem; font-weight: 600; padding: 0.05rem 0.4rem;
      border-radius: 3px; background: #eceaf2; color: #3d3852; vertical-align: middle; }
    .status-chip[data-status='operating'] { background: #dcf1e2; color: #1d5b2e; }
    .status-chip[data-status='care-and-maintenance'] { background: #fbeed5; color: #7a4a06; }
    .status-chip[data-status='under-development'], .status-chip[data-status='feasibility'] { background: #dde8f8; color: #1f4d8a; }
    .stale { margin-top: 0.2rem; font-size: 0.78rem; line-height: 1.3; color: #7a4a06; background: #fbeed5;
      border-radius: 3px; padding: 0.2rem 0.4rem; }
    .children-heading { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.5rem; margin-top: 1rem; }
    .children-heading h4 { margin: 0; }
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
    .ore-scroll { overflow-x: auto; }
    .ore-table .num { min-width: 2.5rem; }
    .ore-table abbr { cursor: help; }
    .combined-label { margin-top: 0.5rem; }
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
  protected readonly analysisOccurrence = signal<MineralOccurrenceInfo | null>(null);
  protected readonly loadingParent = signal(false);
  private readonly parentFailure = signal<{ selection: ReturnType<StateService['selected']>; message: string } | null>(null);
  protected readonly parentError = computed(() => {
    const failure = this.parentFailure();
    return failure && failure.selection === this.state.selected() ? failure.message : null;
  });

  /** Mine worked on the selected occurrence (or on its deposit), from the flattened summary layer. */
  protected readonly mineLink = resource({
    params: () => this.mo() ?? undefined,
    loader: ({ params }) => this.wfs.mineLink(params),
  });
  protected readonly loadingMine = signal(false);
  private readonly mineFailure = signal<{ selection: ReturnType<StateService['selected']>; message: string } | null>(null);
  protected readonly mineError = computed(() => {
    const failure = this.mineFailure();
    return failure && failure.selection === this.state.selected() ? failure.message : null;
  });

  protected async openMine(identifier: string): Promise<void> {
    const selection = this.state.selected();
    this.mineFailure.set(null);
    this.loadingMine.set(true);
    try {
      const mine = await this.wfs.findMine(identifier);
      if (this.state.selected() !== selection || this.state.rightPane() !== 'info') return;
      if (mine) this.openOccurrence(mine);
      else this.mineFailure.set({ selection, message: 'Mine is unavailable in the local dataset.' });
    } catch {
      this.mineFailure.set({ selection, message: 'Could not load the mine. Try again.' });
    } finally {
      this.loadingMine.set(false);
    }
  }

  protected readonly staleEnd = staleOperatingEnd;

  protected statusSlug(status: Ref): string {
    return status.href?.split('/').filter(Boolean).pop() ?? status.title?.trim().toLowerCase().replace(/\s+/g, '-') ?? '';
  }

  protected async openParent(identifier: string): Promise<void> {
    const selection = this.state.selected();
    this.parentFailure.set(null);
    this.loadingParent.set(true);
    try {
      const parent = await this.wfs.findMineralOccurrence(identifier);
      if (this.state.selected() !== selection || this.state.rightPane() !== 'info') return;
      if (parent) {
        this.openOccurrence(parent);
      } else {
        this.parentFailure.set({ selection, message: 'Parent is unavailable in the local dataset.' });
      }
    } catch {
      this.parentFailure.set({ selection, message: 'Could not load the parent. Try again.' });
    } finally {
      this.loadingParent.set(false);
    }
  }

  protected readonly mo = computed(() => {
    const d = this.state.selected()?.detail;
    return d?.kind === 'MineralOccurrence' ? (d as MineralOccurrenceInfo) : null;
  });
  protected readonly commodityNames = computed(() =>
    this.mo()?.commodities.map((commodity) => commodity.label).join(', ') ?? '');

  protected readonly oreTables = computed(() => {
    const feature = this.mo();
    if (!feature) return [];

    const rank = new Map<string, number>(feature.commodities.map((commodity, index) => [commodity.label, index]));
    const compare = (a: string, b: string) =>
      (rank.get(a) ?? Infinity) - (rank.get(b) ?? Infinity) || a.localeCompare(b);

    return feature.estimates.map((estimate) => {
      // Only show categories that report something: an ore tonnage or a grade/amount for some commodity.
      const columns = ORE_CATEGORIES.map((category) => ({
        ...category,
        measures: estimate.measures.filter((measure) => categorySlug(measure) === category.slug),
      })).filter((column) => column.measures.some((measure) =>
        measure.ore || measure.grades.some((grade) => grade.grade || grade.amount)));
      const names = new Set(columns.flatMap((column) =>
        column.measures.flatMap((measure) => measure.grades.map((grade) => grade.commodity))));
      return {
        estimate,
        columns,
        commodities: [...names].sort(compare).map((name) => ({
          name,
          cells: columns.map((column) => column.measures.flatMap((measure) =>
            measure.grades.filter((grade) => grade.commodity === name))),
        })),
        other: estimate.measures
          .filter((measure) => !ORE_CATEGORIES.some((category) => category.slug === categorySlug(measure)))
          .map((measure) => ({ ...measure, grades: [...measure.grades].sort((a, b) => compare(a.commodity, b.commodity)) })),
      };
    });
  });

  protected readonly childOccurrences = this.state.childOccurrences;

  protected openOccurrence(hit: FeatureHit): void {
    this.state.clickHits.set([]);
    this.state.select(hit, true);
  }
  protected readonly mine = computed(() => {
    const d = this.state.selected()?.detail;
    return d?.kind === 'Mine' ? (d as MineInfo) : null;
  });
  protected readonly gmlUrl = computed(() => {
    const hit = this.state.selected();
    return hit ? this.wfs.gmlUrl(hit.typeName, hit.gmlId) : '';
  });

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
