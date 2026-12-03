import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, DestroyRef, input } from '@angular/core';

export interface ChartSeries {
  key: string;
  label: string;
  points: { time: number; date: string; value: number }[];
}

const COLORS = ['#5b1eb3', '#087c77', '#ac4b13', '#2862a7', '#a13270', '#4b7115', '#5e5872'];
const PLOT = { left: 108, right: 910, top: 20, bottom: 312 };

/** Line chart of values over time, one line per series, with a legend. */
@Component({
  selector: 'app-analysis-chart',
  imports: [DatePipe, DecimalPipe],
  template: `
    @if (chart(); as graph) {
      <div class="plot">
        <svg viewBox="0 0 940 365" role="img" [attr.aria-label]="label()">
          @for (tick of graph.yTicks; track $index) {
            <line [attr.x1]="plot.left" [attr.x2]="plot.right" [attr.y1]="tick.pos" [attr.y2]="tick.pos" class="grid" />
            <text [attr.x]="plot.left - 9" [attr.y]="tick.pos + 4" text-anchor="end">{{ tick.value | number:'1.0-4' }}</text>
          }
          <line [attr.x1]="plot.left" [attr.x2]="plot.right" [attr.y1]="plot.bottom" [attr.y2]="plot.bottom" class="axis" />
          @for (tick of graph.xTicks; track $index) {
            <text [attr.x]="tick.pos" [attr.y]="plot.bottom + 24" text-anchor="middle">{{ tick.value | date:'yyyy-MM':'UTC' }}</text>
          }
          @for (series of graph.series; track series.key) {
            <polyline [attr.points]="series.line" [attr.stroke]="series.color" fill="none" stroke-width="2" />
            @for (point of series.points; track $index) {
              <circle [attr.cx]="point.x" [attr.cy]="point.y" r="4" [attr.fill]="series.color">
                <title>{{ series.label }} · {{ point.date }} · {{ point.value | number:'1.0-6' }} {{ unit() }}</title>
              </circle>
            }
          }
        </svg>
      </div>
      <ul class="legend" aria-label="Chart series">
        @for (series of graph.series; track series.key) {
          <li><span class="swatch" [style.background]="series.color"></span>{{ series.label }}</li>
        }
      </ul>
    }
  `,
  styles: `
    .plot { overflow-x: auto; }
    svg { display: block; width: 100%; min-width: 38rem; height: auto; }
    svg text { fill: currentColor; font-size: 12px; }
    .grid { stroke: var(--line, #ddd); }
    .axis { stroke: currentColor; }
    .legend { list-style: none; padding: 0; display: flex; gap: .5rem 1.25rem; flex-wrap: wrap; font-size: .85rem; }
    .swatch { display: inline-block; width: .75rem; height: .75rem; border-radius: 50%; margin-right: .35rem; }
  `,
})
export class AnalysisChart {
  readonly series = input.required<ChartSeries[]>();
  readonly unit = input('');
  readonly label = input('');
  protected readonly plot = PLOT;

  protected readonly chart = computed(() => {
    const series = this.series();
    const all = series.flatMap((s) => s.points);
    if (!all.length) return null;
    let first = Math.min(...all.map((p) => p.time));
    let last = Math.max(...all.map((p) => p.time));
    if (first === last) {
      first -= 86400000 * 180;
      last += 86400000 * 180;
    }
    const min = Math.min(0, ...all.map((p) => p.value));
    let max = Math.max(0, ...all.map((p) => p.value));
    if (min === max) max = min + 1;
    const x = (v: number) => PLOT.left + (v - first) / (last - first) * (PLOT.right - PLOT.left);
    const y = (v: number) => PLOT.bottom - (v - min) / (max - min) * (PLOT.bottom - PLOT.top);
    const plotted = series.map(({ key, label, points: raw }, index) => {
      const points = raw.slice().sort((a, b) => a.time - b.time).map((point) => ({ ...point, x: x(point.time), y: y(point.value) }));
      return { key, label, color: COLORS[index % COLORS.length], points, line: points.map((p) => `${p.x},${p.y}`).join(' ') };
    });
    const ticks = (low: number, high: number, position: (value: number) => number) =>
      Array.from({ length: 5 }, (_, index) => {
        const value = low + (high - low) * index / 4;
        return { value, pos: position(value) };
      });
    return { series: plotted, xTicks: ticks(first, last, x), yTicks: ticks(min, max, y) };
  });
}

/** Shared look of the analysis dialogs: over the map pane, inset by up to 60px, rounded. */
export const ANALYSIS_DIALOG_STYLES = `
  dialog { --inset: clamp(12px, calc(var(--area-width, 100vw) * .08), 60px); box-sizing: border-box; position: fixed; margin: 0; padding: 0;
    top: calc(var(--area-top, 0px) + var(--inset)); left: calc(var(--area-left, 0px) + var(--inset));
    width: max(20rem, calc(var(--area-width, 100vw) - 2 * var(--inset)));
    height: max(16rem, calc(var(--area-height, 100vh) - 2 * var(--inset)));
    max-width: none; max-height: none; overflow: auto; border: 0; border-radius: 10px;
    box-shadow: 0 12px 40px rgb(20 8 60 / 35%); color: inherit; background: var(--pane-bg, #fff); }
  dialog::backdrop { background: rgb(20 8 60 / 18%); }
  header { position: sticky; top: 0; z-index: 1; display: flex; justify-content: space-between;
    align-items: center; gap: 1rem; padding: 1rem clamp(1rem, 4vw, 3rem); color: #fff; background: var(--cgi-indigo, #27214a); }
  header h2, header p { margin: 0; color: inherit; }
  header p { margin-top: .25rem; }
  main { max-width: 76rem; margin: auto; padding: 1rem clamp(1rem, 4vw, 3rem) 2rem; }
  .scope { color: var(--muted, #555); }
  .controls { display: flex; flex-wrap: wrap; gap: 1rem; margin-block: 1rem; }
  .controls label { display: grid; gap: .25rem; font-weight: 600; }
  select, button { font: inherit; padding: .4rem .6rem; }
  button, summary { cursor: pointer; }
  .table-scroll { overflow-x: auto; }
  table { border-collapse: collapse; width: 100%; margin-top: .75rem; }
  th, td { text-align: left; padding: .35rem .5rem; border-bottom: 1px solid var(--line, #ddd); vertical-align: top; }
  td:first-child { white-space: nowrap; }
  .parts { margin: 0; padding-left: 1rem; font-size: .85rem; }
  .carried { color: var(--muted, #555); }
`;

/** Keep a dialog over the map pane (.map-area) as it resizes, and open it modally. */
export function showOverMap(dialog: HTMLDialogElement, destroyRef: DestroyRef): void {
  const area = document.querySelector<HTMLElement>('.map-area');
  if (area) {
    const place = () => {
      const rect = area.getBoundingClientRect();
      dialog.style.setProperty('--area-top', `${rect.top}px`);
      dialog.style.setProperty('--area-left', `${rect.left}px`);
      dialog.style.setProperty('--area-width', `${rect.width}px`);
      dialog.style.setProperty('--area-height', `${rect.height}px`);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(area);
    window.addEventListener('resize', place);
    destroyRef.onDestroy(() => {
      observer.disconnect();
      window.removeEventListener('resize', place);
    });
  }
  dialog.showModal();
}
