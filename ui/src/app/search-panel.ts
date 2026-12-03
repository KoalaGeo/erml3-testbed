import { Component, inject, signal } from '@angular/core';

import { OVERLAY_LAYERS } from './config';
import { StateService } from './state.service';
import { WfsService } from './wfs.service';

@Component({
  selector: 'app-search-panel',
  template: `
    <h2>Search</h2>
    <form class="search" (submit)="$event.preventDefault(); run()">
      <input type="search" placeholder="Name, e.g. Kalgoorlie" aria-label="Search by name"
             [value]="state.searchText()" (input)="state.searchText.set($any($event.target).value)" />
      <select aria-label="Feature type" [value]="scope()" (change)="scope.set($any($event.target).value)">
        <option value="all">All</option>
        @for (t of types; track t.name) { <option [value]="t.name">{{ label(t.name) }}</option> }
      </select>
      <button type="submit" [disabled]="busy() || !state.searchText().trim()">Search</button>
    </form>

    @if (busy()) { <p class="status">Searching…</p> }
    @if (error()) { <p class="status error">{{ error() }}</p> }

    @if (state.searchResults(); as results) {
      @if (results.length === 0) {
        <p class="status">No matches.</p>
      } @else {
        <p class="status">{{ results.length }} result{{ results.length === 1 ? '' : 's' }}</p>
        <ul class="results">
          @for (hit of results; track hit.typeName + hit.gmlId) {
            <li>
              <button type="button" (click)="state.clickHits.set([]); state.select(hit, true)">
                <span class="badge" [class.mine]="hit.typeName === 'er:Mine'">{{ label(hit.typeName) }}</span>
                <span class="name">{{ hit.name }}</span>
                @if (hit.detail.kind === 'MineralOccurrence' && hit.detail.type?.title) {
                  <span class="sub">{{ hit.detail.type.title }}</span>
                }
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
    .sub { font-size: 0.75rem; color: var(--muted); margin-left: auto; white-space: nowrap; }
  `,
})
export class SearchPanel {
  protected readonly state = inject(StateService);
  private readonly wfs = inject(WfsService);
  protected readonly types = OVERLAY_LAYERS.filter((l) => l.queryable);
  protected readonly scope = signal<string>('all');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected label(typeName: string): string {
    return typeName === 'er:Mine' ? 'Mine' : typeName === 'er:MineralOccurrence' ? 'Mineral occurrence' : typeName;
  }

  protected async run(): Promise<void> {
    const text = this.state.searchText().trim();
    if (!text) return;
    const types = this.scope() === 'all' ? this.types.map((t) => t.name) : [this.scope()];
    this.busy.set(true);
    this.error.set(null);
    try {
      this.state.searchResults.set(await this.wfs.search(text, types));
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.busy.set(false);
    }
  }
}
