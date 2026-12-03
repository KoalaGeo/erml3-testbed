import { DecimalPipe } from '@angular/common';
import { afterNextRender, Component, computed, DestroyRef, ElementRef, inject, output, resource, signal, viewChild } from '@angular/core';

import { ANALYSIS_DIALOG_STYLES, AnalysisChart, ChartSeries, showOverMap } from './analysis-chart';
import { DEPOSIT_TYPES_CQL, MINE_STATUS_CLASSES, NO_DEPOSIT_FILTER, NO_MINE } from './config';
import { ResourceTotal, ResourceTotalPart } from './models';
import { unitFactor } from './resource-analysis';
import { StateService } from './state.service';
import { WfsService } from './wfs.service';

const METRICS = [
  { key: 'amount', label: 'Contained commodity' },
  { key: 'grade', label: 'Average grade (ore-weighted)' },
  { key: 'ore', label: 'Ore tonnage' },
] as const;
type Metric = typeof METRICS[number]['key'];
type Area = 'view' | 'all';

/** Value of a total, or one of its parts, for a metric, in tonnes (amount, ore) or a mass fraction (grade). */
function tonnes(metric: Metric, total: ResourceTotal): number | null {
  if (metric === 'amount') return total.amount.tonnes;
  if (metric === 'ore') return total.ore.tonnes;
  return total.grade.amountTonnes !== null && total.grade.oreTonnes ? total.grade.amountTonnes / total.grade.oreTonnes : null;
}

function partTonnes(metric: Metric, part: ResourceTotalPart): number | null {
  if (metric === 'amount') return part.amountTonnes;
  if (metric === 'ore') return part.oreTonnes;
  return part.amountTonnes !== null && part.oreTonnes ? part.amountTonnes / part.oreTonnes : null;
}

/**
 * Resource totals by year over the deposits and projects on the map (the deposits layer filter, in the
 * map view or everywhere) and their zones, computed by the erml:ResourceTotals WPS process.
 */
@Component({
  selector: 'app-area-analysis',
  imports: [AnalysisChart, DecimalPipe],
  template: `
    <dialog #dialog aria-labelledby="area-analysis-title" (close)="closed.emit()">
      <header>
        <div><h2 id="area-analysis-title">Analyse Resources</h2><p>{{ title() }}</p></div>
        <button type="button" autofocus (click)="dialog.close()">Close analysis</button>
      </header>
      <main>
        <div class="controls">
          <label>Area
            <select [value]="area()" (change)="area.set($any($event.target).value)">
              <option value="view" [disabled]="!extent">Current map view</option>
              <option value="all">All deposits and projects</option>
            </select>
          </label>
          <label>Categories
            <select [value]="combine() ? 'combined' : 'separate'" (change)="combine.set($any($event.target).value === 'combined')">
              <option value="combined">Combined</option>
              <option value="separate">Separate</option>
            </select>
          </label>
          @if (result.hasValue() && result.value().commodities.length) {
            <label>Commodity
              <select [value]="result.value().commodity" (change)="chooseCommodity($any($event.target).value)">
                @for (c of result.value().commodities; track c.label) {
                  <option [value]="c.label" [selected]="c.label === result.value().commodity">{{ c.label }} ({{ c.occurrences }})</option>
                }
              </select>
            </label>
            <label>Measure
              <select [value]="metric()" (change)="chooseMetric($any($event.target).value)">
                @for (option of availableMetrics(); track option.key) { <option [value]="option.key">{{ option.label }}</option> }
              </select>
            </label>
            <label>Unit
              <select [value]="unit()" (change)="unitChoice.set($any($event.target).value)">
                @for (name of units(); track name) { <option [value]="name">{{ name }}</option> }
              </select>
            </label>
          }
        </div>
        <p class="scope">{{ filterText }}</p>

        @if (result.isLoading()) {
          <p role="status">Calculating totals on the server…</p>
        } @else if (result.error(); as error) {
          <p role="alert">Could not calculate the totals: {{ $any(error).message ?? error }}</p>
          <button type="button" (click)="result.reload()">Retry</button>
        } @else if (result.hasValue()) {
          @let r = result.value();
          <p class="scope">
            {{ r.selected | number }} deposits and projects, {{ r.occurrences | number }} occurrences with their zones;
            @if (r.commodity) { {{ r.reporting | number }} report {{ r.commodity }}. } @else { none report a dated estimate. }
            Totals add each zone's last estimate per year, whatever its classification code (JORC, NI 43-101, SAMREC, …); a deposit's latest report carries forward until it reports again.
            @if (combine()) { Combined totals add all categories of a kind (e.g. measured + indicated + inferred); resources and reserves stay separate. }
          </p>
          @if (metric() === 'grade') {
            <p class="scope">Average grade is total contained commodity ÷ total ore, using the estimates that give both.</p>
          }
          @if (!chartSeries().length) {
            <p>No totals for this selection.</p>
          } @else {
            <h3>{{ r.commodity }} · {{ metricLabel() }} ({{ unit() }})</h3>
            <app-analysis-chart [series]="chartSeries()" [unit]="unit()"
                                [label]="r.commodity + ' ' + metricLabel() + ' over time'" />
            <details>
              <summary>View yearly totals ({{ rows().length }})</summary>
              <div class="table-scroll">
                <table>
                  <thead><tr><th scope="col">Year</th><th scope="col">Series</th>
                    <th scope="col">{{ metric() === 'grade' ? 'Average' : 'Total' }}</th><th scope="col">Made up of</th>
                    <th scope="col">Largest</th></tr></thead>
                  <tbody>
                    @for (row of rows(); track $index) {
                      <tr><td>{{ row.total.year }}</td><td>{{ row.total.label }}</td>
                        <td>{{ row.value | number:'1.0-6' }} {{ unit() }}</td>
                        <td class="carried">{{ row.count }} estimates
                          @if (row.total.carried) { <br />{{ row.total.carried }} carried from earlier years }
                          @if (row.total.derived && metric() === 'amount') { <br />{{ row.total.derived }} as ore × grade }
                          @if (row.methods) { <br />{{ row.methods }} }</td>
                        <td><ul class="parts">
                          @for (part of row.largest; track $index) {
                            <li>{{ part.occurrence }}@if (part.group) { <span class="carried"> ({{ part.group }})</span> }:
                              {{ part.value | number:'1.0-4' }}
                              @if (part.year !== row.total.year) { <span class="carried">({{ part.date }})</span> }</li>
                          }
                        </ul></td></tr>
                    }
                  </tbody>
                </table>
              </div>
            </details>
          }
        }
      </main>
    </dialog>
  `,
  styles: [ANALYSIS_DIALOG_STYLES],
})
export class AreaAnalysis {
  readonly closed = output();
  private readonly state = inject(StateService);
  private readonly wfs = inject(WfsService);
  private readonly dialogElement = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  /** The map's deposits filter and extent when the dialog opened (the map is behind it). */
  private readonly depositFilter = this.state.depositFilter();
  private readonly depositCql = this.state.depositCql();
  protected readonly extent = this.state.viewExtent();
  protected readonly filterText = this.describeFilter();

  protected readonly area = signal<Area>(this.extent ? 'view' : 'all');
  protected readonly combine = signal(true);
  private readonly commodityChoice = signal<string | undefined>(this.depositFilter.commodity || undefined);

  protected readonly result = resource({
    params: () => {
      const parts = [DEPOSIT_TYPES_CQL];
      if (this.depositCql) parts.push(this.depositCql);
      const e = this.extent;
      if (this.area() === 'view' && e) parts.push(`BBOX(shape, ${e[0]}, ${e[1]}, ${e[2]}, ${e[3]}, 'EPSG:4326')`);
      return { filter: parts.join(' AND '), commodity: this.commodityChoice(), combine: this.combine() };
    },
    loader: ({ params, abortSignal }) => this.wfs.resourceTotals(params, abortSignal),
  });
  private readonly totals = computed(() => this.result.hasValue() ? this.result.value().totals : []);

  protected readonly title = computed(() => this.area() === 'view' ? 'Deposits and projects in the map view' : 'All deposits and projects');

  private readonly metricChoice = signal<Metric>('amount');
  protected readonly availableMetrics = computed(() =>
    METRICS.filter(({ key }) => this.totals().some((t) => tonnes(key, t) !== null)));
  protected readonly metric = computed<Metric>(() => {
    const metrics = this.availableMetrics();
    return metrics.some(({ key }) => key === this.metricChoice()) ? this.metricChoice() : metrics[0]?.key ?? 'amount';
  });
  protected readonly metricLabel = computed(() => METRICS.find(({ key }) => key === this.metric())?.label);

  protected readonly unitChoice = signal<string | null>(null);
  /** Units the commodity is reported in that totals can be converted to, most used first. */
  protected readonly units = computed(() => {
    if (!this.result.hasValue()) return [];
    const metric = this.metric();
    return this.result.value().units[metric].filter((unit) => unitFactor(metric, unit));
  });
  protected readonly unit = computed(() => {
    const choice = this.unitChoice();
    return choice !== null && this.units().includes(choice) ? choice : this.units()[0] ?? '';
  });

  protected readonly rows = computed(() => {
    const metric = this.metric();
    const factor = unitFactor(metric, this.unit());
    if (!factor) return [];
    return this.totals().flatMap((total) => {
      const value = tonnes(metric, total);
      if (value === null) return [];
      const largest = total.largest.flatMap((part) => {
        const v = partTonnes(metric, part);
        return v === null ? [] : [{ ...part, value: v / factor, year: Number(part.date.slice(0, 4)) }];
      }).slice(0, 6);
      const count = metric === 'amount' ? total.amount.parts : metric === 'ore' ? total.ore.parts : total.grade.parts;
      // name the classification codes only when a total mixes them
      const methods = total.methods.length > 1 ? total.methods.map((m) => `${m.parts} ${m.label}`).join(', ') : '';
      return [{ total, value: value / factor, largest, count, methods }];
    });
  });

  protected readonly chartSeries = computed((): ChartSeries[] => {
    const groups = new Map<string, ChartSeries>();
    for (const { total, value } of this.rows()) {
      const series = groups.get(total.series) ?? { key: total.series, label: total.label, points: [] };
      groups.set(total.series, series);
      series.points.push({ time: total.time, date: total.date, value });
    }
    return [...groups.values()];
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => showOverMap(this.dialogElement().nativeElement, destroyRef));
  }

  protected chooseCommodity(label: string): void {
    this.commodityChoice.set(label);
    this.unitChoice.set(null);
  }

  protected chooseMetric(value: string): void {
    const choice = METRICS.find((metric) => metric.key === value);
    if (choice) this.metricChoice.set(choice.key);
    this.unitChoice.set(null);
  }

  private describeFilter(): string {
    const f = this.depositFilter;
    const parts: string[] = [];
    if (f.commodity) parts.push(`${f.commodityMatch === 'main' ? 'main commodity' : 'commodity'} ${f.commodity}`);
    if (f.statuses.length < NO_DEPOSIT_FILTER.statuses.length) {
      const labels = [...MINE_STATUS_CLASSES, { key: NO_MINE, label: 'no mine' }]
        .filter((c) => f.statuses.includes(c.key)).map((c) => c.label.toLowerCase());
      parts.push(labels.length ? `mine status: ${labels.join(', ')}` : 'no mine status selected');
    }
    return parts.length
      ? `Deposits and projects matching the map's deposits filter (${parts.join('; ')}).`
      : 'All deposits and projects (the map\'s deposits filter is not set).';
  }
}
