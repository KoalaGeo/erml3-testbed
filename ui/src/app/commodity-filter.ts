import { Component, input, output } from '@angular/core';

import { CommodityFilter } from './config';

let nextId = 0;

/** Commodity picker (with main / any match) shared by the deposits and mines layer filters. */
@Component({
  selector: 'app-commodity-filter',
  template: `
    <label class="field">
      Commodity
      <select [value]="value().commodity" (change)="patch({ commodity: $any($event.target).value })">
        <option value="">Any commodity</option>
        @for (c of options(); track c.label) {
          <option [value]="c.label" [selected]="c.label === value().commodity">{{ c.label }} ({{ c.count }})</option>
        }
      </select>
    </label>
    @if (error()) { <p class="note">Could not load commodities.</p> }
    @if (value().commodity) {
      <div class="match" role="radiogroup" aria-label="Commodity match">
        <label class="check"><input type="radio" [name]="name" value="main" [checked]="value().commodityMatch === 'main'"
               (change)="patch({ commodityMatch: 'main' })" />Main commodity</label>
        <label class="check"><input type="radio" [name]="name" value="any" [checked]="value().commodityMatch === 'any'"
               (change)="patch({ commodityMatch: 'any' })" />Any of its commodities</label>
      </div>
    }
  `,
  styles: `
    :host { display: grid; gap: 0.5rem; }
    .field { display: grid; gap: 0.2rem; }
    .field select { font: inherit; padding: 0.2rem; }
    .match { display: grid; gap: 0.25rem; }
    .check { display: flex; gap: 0.4rem; align-items: center; cursor: pointer; }
    .note { margin: 0; font-style: italic; color: var(--muted); }
  `,
})
export class CommodityFilterControl {
  readonly value = input.required<CommodityFilter>();
  readonly options = input<{ label: string; count: number }[]>([]);
  readonly error = input(false);
  readonly changed = output<Partial<CommodityFilter>>();
  protected readonly name = `commodity-match-${nextId++}`;

  protected patch(change: Partial<CommodityFilter>): void {
    this.changed.emit(change);
  }
}
