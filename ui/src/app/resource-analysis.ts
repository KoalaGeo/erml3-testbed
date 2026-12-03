import { DecimalPipe } from '@angular/common';
import { afterNextRender, Component, computed, DestroyRef, ElementRef, inject, input, output, resource, signal, viewChild } from '@angular/core';

import { ANALYSIS_DIALOG_STYLES, AnalysisChart, ChartSeries, showOverMap } from './analysis-chart';
import { MineralOccurrenceInfo, Qty } from './models';
import { WfsService } from './wfs.service';

const METRICS = [
  { key: 'amount', label: 'Contained commodity', totalLabel: 'Contained commodity' },
  { key: 'grade', label: 'Commodity grade', totalLabel: 'Average grade (ore-weighted)' },
  { key: 'ore', label: 'Ore tonnage', totalLabel: 'Ore tonnage' },
] as const;
type Metric = typeof METRICS[number]['key'];
type ViewMode = 'total' | 'individual';

interface EstimatePoint {
  occurrence: string;
  /** identifier (or gml:id) of the occurrence the estimate belongs to */
  occurrenceId: string;
  /** identifier of its parent occurrence, used to group zones into a deposit */
  parentId?: string;
  kind: string;
  category: string;
  method: string;
  source?: string;
  commodity: string;
  date: string;
  time: number;
  series: string;
  quantities: Record<Metric, Qty | undefined>;
  /** contained amount was calculated from ore × grade */
  derived?: boolean;
}

type ValueRow = EstimatePoint & { value: number };

/** One zone's contribution to a yearly total, in tonnes. */
interface TotalPart {
  occurrence: string;
  category: string;
  date: string;
  amountT?: number;
  oreT?: number;
  derived?: boolean;
}

interface TotalGroup {
  year: number;
  time: number;
  date: string;
  label: string;
  series: string;
  parts: TotalPart[];
}


/** Mass units in tonnes. */
export const TONNES: Record<string, number> = { t: 1, kt: 1e3, Mt: 1e6, kg: 1e-3, g: 1e-6, oz: 31.1034768e-6, koz: 31.1034768e-3, Moz: 31.1034768 };
/** Grade units as a mass fraction. */
export const FRACTION: Record<string, number> = { '%': 1e-2, 'kg/t': 1e-3, 'g/t': 1e-6, ppm: 1e-6, ppb: 1e-9 };
const KIND_TOTALS: Record<string, string> = {
  Resource: 'Total mineral resource', Reserve: 'Total ore reserve', Endowment: 'Total endowment',
};

const occurrenceKey = (occurrence: MineralOccurrenceInfo) => occurrence.identifier ?? occurrence.gmlId;
const yearOf = (time: number) => new Date(time).getUTCFullYear();
/** Factor converting a value of `metric` in `unit` to tonnes (amount, ore) or a mass fraction (grade). */
export const unitFactor = (metric: Metric, unit: string | undefined): number | undefined =>
  (metric === 'grade' ? FRACTION : TONNES)[unit ?? ''];
const inTonnes = (quantity?: Qty): number | undefined => {
  const factor = TONNES[quantity?.uom ?? ''];
  return quantity && factor && Number.isFinite(quantity.value) ? quantity.value * factor : undefined;
};

/** Contained commodity from ore × grade, in tonnes, when both units are understood. */
function containedTonnes(ore?: Qty, grade?: Qty): number | undefined {
  const oreT = inTonnes(ore);
  const gradeFactor = unitFactor('grade', grade?.uom);
  if (oreT === undefined || !grade || !gradeFactor || !Number.isFinite(grade.value)) return undefined;
  return oreT * grade.value * gradeFactor;
}

/**
 * Fill in contained commodity where an estimate gives ore and grade but no amount, expressed in the
 * mass unit that commodity is most often reported in (tonnes if it never is).
 */
function deriveAmounts(points: EstimatePoint[]): EstimatePoint[] {
  const unitCounts = new Map<string, Map<string, number>>();
  for (const { commodity, quantities: { amount } } of points) {
    if (!amount?.uom || inTonnes(amount) === undefined) continue;
    const counts = unitCounts.get(commodity) ?? new Map<string, number>();
    unitCounts.set(commodity, counts);
    counts.set(amount.uom, (counts.get(amount.uom) ?? 0) + 1);
  }
  return points.map((point) => {
    if (point.quantities.amount && Number.isFinite(point.quantities.amount.value)) return point;
    const tonnes = containedTonnes(point.quantities.ore, point.quantities.grade);
    if (tonnes === undefined) return point;
    const counts = [...(unitCounts.get(point.commodity) ?? [])].sort((a, b) => b[1] - a[1]);
    const uom = counts[0]?.[0] ?? 't';
    return { ...point, derived: true, quantities: { ...point.quantities, amount: { value: tonnes / TONNES[uom], uom } } };
  });
}

function estimatePoints(occurrences: MineralOccurrenceInfo[]): EstimatePoint[] {
  const points: EstimatePoint[] = [];
  for (const occurrence of occurrences) {
    for (const estimate of occurrence.estimates) {
      if (!estimate.date) continue;
      const time = Date.parse(estimate.date);
      if (!Number.isFinite(time)) continue;
      const method = estimate.method?.title ?? estimate.method?.href ?? 'Unspecified method';
      for (const measure of estimate.measures) {
        const category = measure.category?.title ?? measure.category?.href?.split('/').pop() ?? measure.kind;
        for (const grade of measure.grades) {
          points.push({
            occurrence: occurrence.name, occurrenceId: occurrenceKey(occurrence), parentId: occurrence.parent?.href,
            kind: measure.kind, category, method, source: estimate.source,
            commodity: grade.commodity, date: estimate.date, time,
            series: JSON.stringify([occurrenceKey(occurrence), measure.kind, category, method]),
            quantities: { amount: grade.amount, grade: grade.grade, ore: measure.ore },
          });
        }
      }
    }
  }
  return deriveAmounts(points);
}

/**
 * Sum estimates across the tree, year by year, keeping contained amount and ore in tonnes so any metric
 * (including ore-weighted grade) can be read off afterwards.
 * - An occurrence's own estimates are ignored when a descendant reports too, to avoid double counting.
 * - Each zone contributes the last estimate of each kind it reported in a year, whatever its
 *   classification code (JORC, NI 43-101, SAMREC, ...): codes are summed together.
 * - Zones are grouped by their parent (normally the deposit). A group's report for a year replaces its
 *   previous one entirely, so zones dropped from a later report stop counting; in years the group does
 *   not report, its latest report carries forward.
 * - Series are per kind + category, or per kind when categories are combined.
 */
function sumByYear(points: EstimatePoint[], occurrences: MineralOccurrenceInfo[], combine: boolean): TotalGroup[] {
  const usable = points.flatMap((point) => {
    const amountT = inTonnes(point.quantities.amount);
    const oreT = inTonnes(point.quantities.ore);
    return amountT === undefined && oreT === undefined ? [] : [{ ...point, amountT, oreT }];
  });
  type Usable = typeof usable[number];

  const parentOf = new Map(occurrences.map((o) => [occurrenceKey(o), o.parent?.href]));
  const covered = new Set<string>();
  for (const id of new Set(usable.map((row) => row.occurrenceId))) {
    const visited = new Set<string>();
    for (let parent = parentOf.get(id); parent && !visited.has(parent); parent = parentOf.get(parent)) {
      visited.add(parent);
      covered.add(parent);
    }
  }
  const leafRows = usable.filter((row) => !covered.has(row.occurrenceId));

  const latestInYear = new Map<string, number>();
  for (const row of leafRows) {
    const key = `${row.occurrenceId}|${row.kind}|${yearOf(row.time)}`;
    latestInYear.set(key, Math.max(latestInYear.get(key) ?? -Infinity, row.time));
  }
  const reports = new Map<string, Map<number, Usable[]>>();
  for (const row of leafRows) {
    const year = yearOf(row.time);
    if (latestInYear.get(`${row.occurrenceId}|${row.kind}|${year}`) !== row.time) continue;
    const group = row.parentId ?? row.occurrenceId;
    const years = reports.get(group) ?? new Map<number, Usable[]>();
    reports.set(group, years);
    years.set(year, [...(years.get(year) ?? []), row]);
  }

  const years = [...new Set(leafRows.map((row) => yearOf(row.time)))].sort((a, b) => a - b);
  const totals: TotalGroup[] = [];
  for (const year of years) {
    const current: Usable[] = [];
    let time = -Infinity;
    for (const groupYears of reports.values()) {
      const latest = Math.max(...[...groupYears.keys()].filter((y) => y <= year));
      if (!Number.isFinite(latest)) continue;
      const groupRows = groupYears.get(latest)!;
      current.push(...groupRows);
      if (latest === year) time = Math.max(time, ...groupRows.map((row) => row.time));
    }
    const bySeries = new Map<string, TotalGroup>();
    for (const row of current) {
      const series = JSON.stringify(combine ? [row.kind] : [row.kind, row.category]);
      const label = combine ? KIND_TOTALS[row.kind] ?? `Total ${row.kind}` : row.category;
      const total = bySeries.get(series) ?? { year, time, date: new Date(time).toISOString().slice(0, 10), label, series, parts: [] };
      bySeries.set(series, total);
      total.parts.push({ occurrence: row.occurrence, category: row.category, date: row.date,
        amountT: row.amountT, oreT: row.oreT, derived: row.derived });
    }
    totals.push(...bySeries.values());
  }
  return totals.sort((a, b) => b.time - a.time || a.label.localeCompare(b.label));
}

@Component({
  selector: 'app-resource-analysis',
  imports: [AnalysisChart, DecimalPipe],
  template: `
    <dialog #dialog aria-labelledby="analysis-title" (close)="closed.emit()">
      <header>
        <div><h2 id="analysis-title">Analyse Resources</h2><p>{{ occurrence().name }}</p></div>
        <button type="button" autofocus (click)="dialog.close()">Close analysis</button>
      </header>
      <main>
        @if (tree.isLoading()) {
          <p role="status">Loading estimates for this occurrence and its descendants…</p>
        } @else if (tree.error()) {
          <p role="alert">Could not load the occurrence tree.</p>
          <button type="button" (click)="tree.reload()">Retry</button>
        } @else if (!commodities().length) {
          <p>No dated commodity estimates were found for this occurrence or its descendants.</p>
        } @else {
          <p class="scope">
            {{ occurrenceCount() }} occurrences checked, including the selected occurrence.
            @if (mode() === 'total') {
              Totals add each zone's last estimate per year, whatever its classification code; a deposit's latest report carries forward until it reports again.
            } @else {
              Estimates for different occurrences, categories, and reporting methods are shown separately to avoid double counting.
            }
          </p>
          <div class="controls">
            @if (occurrenceCount() > 1) {
              <label>View
                <select [value]="mode()" (change)="chooseMode($event)">
                  <option value="total">Total by year</option>
                  <option value="individual">Each occurrence</option>
                </select>
              </label>
            }
            @if (mode() === 'total') {
              <label>Categories
                <select [value]="combine() ? 'combined' : 'separate'" (change)="combine.set($any($event.target).value === 'combined')">
                  <option value="combined">Combined</option>
                  <option value="separate">Separate</option>
                </select>
              </label>
            }
            <label>Commodity
              <select [value]="commodity()" (change)="chooseCommodity($event)">
                @for (name of commodities(); track name) { <option [value]="name">{{ name }}</option> }
              </select>
            </label>
            <label>Measure
              <select [value]="metric()" (change)="chooseMetric($event)">
                @for (option of availableMetrics(); track option.key) {
                  <option [value]="option.key">{{ mode() === 'total' ? option.totalLabel : option.label }}</option>
                }
              </select>
            </label>
            <label>Unit
              <select [value]="unit()" (change)="unitChoice.set($any($event.target).value)">
                @for (name of units(); track name) { <option [value]="name">{{ name || 'Not specified' }}</option> }
              </select>
            </label>
          </div>
          @if (mode() === 'total' && combine()) {
            <p class="scope">Combined totals add all categories of a kind (e.g. measured + indicated + inferred).
              Resources and reserves stay separate, as resources usually include reserves.</p>
          }
          @if (metric() === 'amount' && hasDerived()) {
            <p class="scope">Where an estimate gives ore and grade but no contained amount, the amount is calculated as ore × grade.</p>
          }
          @if (metric() === 'grade' && mode() === 'total') {
            <p class="scope">Average grade is total contained commodity ÷ total ore, using the estimates that give both.</p>
          }
          @if (metric() === 'ore') {
            <p class="scope">Ore tonnage is the total ore in each estimate category that reports this commodity.</p>
          }
          @if (chartSeries().length) {
            <h3>{{ commodity() }} · {{ metricLabel() }} @if (unit()) { ({{ unit() }}) }
              @if (mode() === 'total') { · {{ occurrence().name }} }</h3>
            <app-analysis-chart [series]="chartSeries()" [unit]="unit()"
                                [label]="commodity() + ' ' + metricLabel() + ' over time'" />
            @if (mode() === 'total') {
              <details>
                <summary>View yearly totals ({{ totals().length }})</summary>
                <div class="table-scroll">
                  <table>
                    <thead><tr><th scope="col">Year</th><th scope="col">Series</th>
                      <th scope="col">{{ metric() === 'grade' ? 'Average' : 'Total' }}</th><th scope="col">Made up of</th></tr></thead>
                    <tbody>
                      @for (row of totals(); track $index) {
                        <tr><td>{{ row.year }}</td><td>{{ row.label }}</td>
                          <td>{{ row.value | number:'1.0-6' }} {{ unit() }}</td>
                          <td><ul class="parts">
                            @for (part of row.parts; track $index) {
                              <li>{{ part.occurrence }}{{ combine() ? ' (' + part.category + ')' : '' }}: {{ part.value | number:'1.0-6' }}
                                @if (part.derived && metric() === 'amount') { <span class="carried">(ore × grade)</span> }
                                @if (yearOf(part.date) !== row.year) { <span class="carried">(carried from {{ part.date }})</span> }
                              </li>
                            }
                          </ul></td></tr>
                      }
                    </tbody>
                  </table>
                </div>
              </details>
            } @else {
              <details>
                <summary>View estimate values ({{ rows().length }})</summary>
                <div class="table-scroll">
                  <table>
                    <thead><tr><th scope="col">Date</th><th scope="col">Occurrence</th><th scope="col">Category</th><th scope="col">Method</th>
                      <th scope="col">Value</th><th scope="col">Source</th></tr></thead>
                    <tbody>
                      @for (row of rows(); track $index) {
                        <tr><td>{{ row.date }}</td><td>{{ row.occurrence }}</td><td>{{ row.category }}</td><td>{{ row.method }}</td>
                          <td>{{ row.value | number:'1.0-6' }} {{ unit() }}
                            @if (row.derived && metric() === 'amount') { <span class="carried">(ore × grade)</span> }</td>
                          <td>{{ row.source ?? '–' }}</td></tr>
                      }
                    </tbody>
                  </table>
                </div>
              </details>
            }
          }
        }
      </main>
    </dialog>
  `,
  styles: [ANALYSIS_DIALOG_STYLES],
})
export class ResourceAnalysis {
  readonly occurrence = input.required<MineralOccurrenceInfo>();
  readonly closed = output();
  private readonly wfs = inject(WfsService);
  private readonly dialogElement = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly tree = resource({
    params: () => this.occurrence(),
    loader: ({ params, abortSignal }) => this.wfs.occurrenceTree(params, abortSignal),
  });
  protected readonly occurrenceCount = computed(() => this.tree.hasValue() ? this.tree.value().length : 0);
  private readonly points = computed(() => this.tree.hasValue() ? estimatePoints(this.tree.value()) : []);
  protected readonly commodities = computed(() => [...new Set(this.points()
    .filter((point) => METRICS.some(({ key }) => this.hasValue(point, key)))
    .map((point) => point.commodity))].sort((a, b) => a.localeCompare(b)));

  private readonly modeChoice = signal<ViewMode>('total');
  protected readonly mode = computed<ViewMode>(() => this.occurrenceCount() > 1 ? this.modeChoice() : 'individual');
  protected readonly combine = signal(true);

  private readonly commodityChoice = signal('');
  protected readonly commodity = computed(() => {
    const choices = this.commodities();
    return choices.includes(this.commodityChoice()) ? this.commodityChoice() : choices[0] ?? '';
  });
  private readonly commodityPoints = computed(() => this.points().filter((point) => point.commodity === this.commodity()));
  private readonly metricChoice = signal<Metric>('amount');
  protected readonly availableMetrics = computed(() => METRICS.filter(({ key }) => this.mode() === 'total' && key === 'grade'
    ? this.commodityPoints().some((point) => inTonnes(point.quantities.amount) !== undefined && inTonnes(point.quantities.ore) !== undefined)
    : this.commodityPoints().some((point) => this.hasValue(point, key))));
  protected readonly metric = computed(() => {
    const metrics = this.availableMetrics();
    return metrics.some(({ key }) => key === this.metricChoice()) ? this.metricChoice() : metrics[0]?.key ?? 'amount';
  });
  protected readonly metricLabel = computed(() => {
    const metric = METRICS.find(({ key }) => key === this.metric());
    return this.mode() === 'total' ? metric?.totalLabel : metric?.label;
  });
  protected readonly unitChoice = signal<string | null>(null);
  /** Units reported for the metric; totals are converted, so they offer only units they can convert to. */
  protected readonly units = computed(() => {
    const counts = new Map<string, number>();
    for (const point of this.commodityPoints()) {
      const quantity = point.quantities[this.metric()];
      if (!quantity || !Number.isFinite(quantity.value)) continue;
      const unit = quantity.uom ?? '';
      if (this.mode() === 'total' && !unitFactor(this.metric(), unit)) continue;
      counts.set(unit, (counts.get(unit) ?? 0) + 1);
    }
    return [...counts].sort((a, b) => b[1] - a[1]).map(([unit]) => unit);
  });
  protected readonly unit = computed(() => {
    const choice = this.unitChoice();
    return choice !== null && this.units().includes(choice) ? choice : this.units()[0] ?? '';
  });
  protected readonly rows = computed(() => {
    const rows = this.commodityPoints().flatMap((point): ValueRow[] => {
      const quantity = point.quantities[this.metric()];
      return quantity && Number.isFinite(quantity.value) && (quantity.uom ?? '') === this.unit()
        ? [{ ...point, value: quantity.value }] : [];
    });
    return rows.sort((a, b) => b.time - a.time);
  });
  protected readonly hasDerived = computed(() => this.mode() === 'total'
    ? this.totalGroups().some((group) => group.parts.some((part) => part.derived))
    : this.rows().some((row) => row.derived));

  private readonly totalGroups = computed(() => this.mode() === 'total' && this.tree.hasValue()
    ? sumByYear(this.commodityPoints(), this.tree.value(), this.combine()) : []);
  /** Yearly totals for the chosen metric and unit. */
  protected readonly totals = computed(() => {
    const metric = this.metric();
    const factor = unitFactor(metric, this.unit());
    if (!factor) return [];
    return this.totalGroups().flatMap((group) => {
      const parts = group.parts.flatMap((part) => {
        const tonnes = metric === 'amount' ? part.amountT
          : metric === 'ore' ? part.oreT
          : part.amountT !== undefined && part.oreT ? part.amountT / part.oreT : undefined;
        return tonnes === undefined ? [] : [{ ...part, value: tonnes / factor }];
      });
      if (!parts.length) return [];
      const value = metric === 'grade'
        ? parts.reduce((sum, part) => sum + part.amountT!, 0) / parts.reduce((sum, part) => sum + part.oreT!, 0) / factor
        : parts.reduce((sum, part) => sum + part.value, 0);
      return [{ ...group, parts, value }];
    });
  });

  protected readonly chartSeries = computed((): ChartSeries[] => {
    const groups = new Map<string, ChartSeries>();
    const source = this.mode() === 'total'
      ? this.totals()
      : this.rows().map((row) => ({ ...row, label: `${row.occurrence} · ${row.category} · ${row.method}` }));
    for (const row of source) {
      const series = groups.get(row.series) ?? { key: row.series, label: row.label, points: [] };
      groups.set(row.series, series);
      series.points.push({ time: row.time, date: row.date, value: row.value });
    }
    return [...groups.values()];
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => showOverMap(this.dialogElement().nativeElement, destroyRef));
  }

  protected yearOf(date: string): number {
    return yearOf(Date.parse(date));
  }

  protected chooseMode(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === 'total' || value === 'individual') this.modeChoice.set(value);
    this.unitChoice.set(null);
  }

  protected chooseCommodity(event: Event): void {
    this.commodityChoice.set((event.target as HTMLSelectElement).value);
    this.unitChoice.set(null);
  }

  protected chooseMetric(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    const choice = METRICS.find((metric) => metric.key === value);
    if (choice) this.metricChoice.set(choice.key);
    this.unitChoice.set(null);
  }

  private hasValue(point: EstimatePoint, metric: Metric): boolean {
    const quantity = point.quantities[metric];
    return !!quantity && Number.isFinite(quantity.value);
  }
}
