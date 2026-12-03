import { Component, inject, signal } from '@angular/core';

import { OVERLAY_LAYERS, TYPE_LABELS, TypeName } from './config';
import { DataService } from './data.service';
import { StateService } from './state.service';

@Component({
  selector: 'app-search-panel',
  template: `
    <h2>Search</h2>
    <form class="search" (submit)="$event.preventDefault(); run()">
      <input type="search" placeholder="Name, e.g. Kalgoorlie" aria-label="Search by name"
             [value]="state.searchText()" (input)="state.searchText.set($any($event.target).value)" />
      <select aria-label="Feature type" [value]="scope()" (change)="scope.set($any($event.target).value)">
        <option value="all">All</option>
        @for (t of types; track t) { <option [value]="t">{{ labels[t] }}</option> }
      </select>
      <button type="submit" [disabled]="!data.snapshot.hasValue() || !state.searchText().trim()">Search</button>
    </form>

    @if (data.snapshot.isLoading()) { <p class="status">Loading the snapshot…</p> }

    @if (state.searchResults(); as results) {
      @if (results.length === 0) {
        <p class="status">No matches.</p>
      } @else {
        <p class="status">{{ results.length }} result{{ results.length === 1 ? '' : 's' }}</p>
        <ul class="results">
          @for (hit of results; track hit.gmlId) {
            <li>
              <button type="button" (click)="state.open(hit, { zoom: true })">
                @if (hit.typeName === 'er:Mine') {
                  <span class="badge mine">Mine</span>
                } @else if (hit.type) {
                  <span class="badge">{{ hit.type }}</span>
                }
                <span class="name">{{ hit.name }}</span>
              </button>
            </li>
          }
        </ul>
      }
    }
  `,
  styles: `
    h2 { margin: 0 0 0.75rem; font-size: 1.05rem; }
    .search { display: grid; grid-template-columns: 1fr auto; gap: 0.4rem; }
    .search input { grid-column: 1 / -1; }
    input, select, button { font: inherit; padding: 0.35rem 0.5rem; border: 1px solid var(--line-strong); border-radius: 4px; }
    button[type="submit"] { background: var(--cgi-purple); color: #fff; border-color: var(--cgi-purple); cursor: pointer; }
    button[type="submit"]:disabled { background: var(--line-strong); border-color: var(--line-strong); cursor: default; }
    .status { font-size: 0.85rem; color: var(--muted); margin: 0.6rem 0 0.3rem; }
    .error { color: var(--error); }
    .results { list-style: none; padding: 0; margin: 0; }
    .results button {
      display: flex; gap: 0.5rem; align-items: center; width: 100%; text-align: left;
      background: none; border: 0; border-bottom: 1px solid var(--line); padding: 0.45rem 0.2rem; cursor: pointer;
    }
    .results button:hover { background: var(--hover); }
    .badge { font-size: 0.7rem; padding: 0.1rem 0.35rem; border-radius: 3px; background: var(--cgi-purple); color: #fff; white-space: nowrap; }
    .badge.mine { background: var(--cgi-indigo); }
    .name { font-size: 0.9rem; }
  `,
})
export class SearchPanel {
  protected readonly state = inject(StateService);
  protected readonly data = inject(DataService);
  protected readonly types = OVERLAY_LAYERS.filter((l) => l.queryable).map((l) => l.typeName).reverse();
  protected readonly labels = TYPE_LABELS;
  protected readonly scope = signal<TypeName | 'all'>('all');

  protected run(): void {
    const text = this.state.searchText().trim();
    if (!text) return;
    const scope = this.scope();
    this.state.searchResults.set(this.data.search(text, scope === 'all' ? this.types : [scope]));
  }
}
