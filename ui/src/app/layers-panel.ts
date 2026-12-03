import { Component, WritableSignal, computed, inject, resource } from '@angular/core';

import { CommodityFilterControl } from './commodity-filter';
import {
  CommodityFilter, DEPOSIT_TYPES_CQL, LayerDef, MINERAL_OCCURRENCE_LAYER, MINERAL_OCCURRENCE_VIEW_LAYER, MINE_STATUS_CLASSES, MINE_VIEW_LAYER,
  MineFilter, NO_DEPOSIT_FILTER, NO_MINE, NO_MINE_FILTER, WMS_URL,
} from './config';
import { WfsService } from './wfs.service';
import { Basemap, StateService } from './state.service';

@Component({
  selector: 'app-layers-panel',
  imports: [CommodityFilterControl],
  template: `
    <h2>Layers</h2>
    <ul class="layers">
      @for (layer of state.layers(); track layer.name) {
        <li>
          <label class="toggle">
            <input type="checkbox" [checked]="layer.visible"
                   (change)="state.updateLayer(layer.name, { visible: $any($event.target).checked })" />
            <span>{{ layer.title }}</span>
          </label>
          <div class="meta">
            <code>{{ layer.name }}</code>
            @if (!layer.queryable) { <span class="note">not clickable</span> }
          </div>
          @if (layer.visible) {
            <label class="opacity">
              Opacity
              <input type="range" min="0" max="1" step="0.05" [value]="layer.opacity"
                     (input)="state.updateLayer(layer.name, { opacity: +$any($event.target).value })" />
            </label>
            @if (layer.name === 'er:Mine') {
              <fieldset class="filter">
                <legend>Filter mines @if (filtered()) { <button type="button" class="link" (click)="state.mineFilter.set(noMineFilter)">Clear</button> }</legend>
                <div class="statuses" role="group" aria-label="Status">
                  @for (cls of statusClasses; track cls.key) {
                    <label class="check">
                      <input type="checkbox" [checked]="state.mineFilter().statuses.includes(cls.key)"
                             (change)="toggleStatus(state.mineFilter, cls.key, $any($event.target).checked)" />
                      <span class="swatch" [attr.data-status]="cls.key"></span>{{ cls.label }}
                    </label>
                  }
                </div>
                <app-commodity-filter [value]="state.mineFilter()" [options]="mineCommodities.value() ?? []"
                                      [error]="!!mineCommodities.error()" (changed)="patchMine($event)" />
              </fieldset>
            } @else {
              <img class="legend" [src]="legendUrl(layer)" [alt]="'Legend for ' + layer.title" />
              @if (layer.name === depositLayer) {
                <fieldset class="filter">
                  <legend>Filter deposits @if (state.depositCql()) { <button type="button" class="link" (click)="state.depositFilter.set(noDepositFilter)">Clear</button> }</legend>
                  <div class="statuses" role="group" aria-labelledby="deposit-status">
                    <span id="deposit-status" class="group-label">Status of the mine working it</span>
                    @for (cls of depositStatusClasses; track cls.key) {
                      <label class="check">
                        <input type="checkbox" [checked]="state.depositFilter().statuses.includes(cls.key)"
                               (change)="toggleStatus(state.depositFilter, cls.key, $any($event.target).checked)" />
                        {{ cls.label }}
                      </label>
                    }
                  </div>
                  <app-commodity-filter [value]="state.depositFilter()" [options]="depositCommodities.value() ?? []"
                                        [error]="!!depositCommodities.error()"
                                        (changed)="patchDeposit($event)" />
                </fieldset>
              }
            }
          }
        </li>
      }
      <li>
        <fieldset class="basemap">
          <legend>Basemap</legend>
          @for (option of basemaps; track option.value) {
            <label class="toggle">
              <input type="radio" name="basemap" [value]="option.value" [checked]="state.basemap() === option.value"
                     (change)="state.basemap.set(option.value)" />
              <span>{{ option.label }}</span>
            </label>
          }
        </fieldset>
      </li>
    </ul>
  `,
  styles: `
    h2 { margin: 0 0 0.75rem; font-size: 1.05rem; }
    .layers { list-style: none; margin: 0; padding: 0; }
    .layers li { padding: 0.6rem 0; border-bottom: 1px solid var(--line); }
    .toggle { display: flex; gap: 0.5rem; align-items: center; font-weight: 600; cursor: pointer; }
    .meta { margin: 0.2rem 0 0 1.6rem; font-size: 0.78rem; color: var(--muted); display: flex; gap: 0.5rem; }
    .note { font-style: italic; }
    .opacity { display: flex; gap: 0.5rem; align-items: center; margin: 0.4rem 0 0 1.6rem; font-size: 0.8rem; }
    .opacity input { flex: 1; }
    .basemap { border: 0; margin: 0; padding: 0; display: grid; gap: 0.35rem; }
    .basemap legend { font-weight: 600; padding: 0; margin-bottom: 0.35rem; }
    .basemap .toggle { font-weight: 400; }
    .filter { border: 0; margin: 0.5rem 0 0 1.6rem; padding: 0; display: grid; gap: 0.5rem; font-size: 0.85rem; }
    .filter legend { font-weight: 600; padding: 0; margin-bottom: 0.35rem; display: flex; gap: 0.5rem; align-items: baseline; }
    .statuses { display: grid; gap: 0.25rem; }
    .group-label { color: var(--muted); }
    .check { display: flex; gap: 0.4rem; align-items: center; cursor: pointer; }
    .swatch { width: 11px; height: 11px; border: 1px solid rgb(0 0 0 / 55%); flex: none; background: #9E9E9E; }
    .swatch[data-status='operating'] { background: #2E9E44; }
    .swatch[data-status='development'] { background: #9CCC65; }
    .swatch[data-status='feasibility'] { background: #3B82F6; }
    .swatch[data-status='care'] { background: #F59E0B; }
    .swatch[data-status='closed'] { background: #D7263D; }
    .swatch[data-status='historic'] { background: #8D6E63; }
    .link { border: 0; background: none; padding: 0; color: var(--accent, #5b1eb3); text-decoration: underline; cursor: pointer; font: inherit; font-weight: 400; }
    .legend { display: block; margin: 0.5rem 0 0 1.6rem; max-width: calc(100% - 1.6rem); }
  `,
})
export class LayersPanel {
  protected readonly state = inject(StateService);
  protected readonly basemaps: { value: Basemap; label: string }[] = [
    { value: 'osm', label: 'OpenStreetMap' },
    { value: 'satellite', label: 'Satellite (Esri World Imagery)' },
    { value: 'none', label: 'None' },
  ];

  private readonly wfs = inject(WfsService);
  protected readonly statusClasses = MINE_STATUS_CLASSES;
  protected readonly noMineFilter = NO_MINE_FILTER;
  protected readonly noDepositFilter = NO_DEPOSIT_FILTER;
  protected readonly depositStatusClasses = [
    ...MINE_STATUS_CLASSES, { key: NO_MINE, label: 'No mine' },
  ];
  protected readonly depositLayer = MINERAL_OCCURRENCE_LAYER;
  protected readonly filtered = computed(() => this.state.mineCql() !== null);
  protected readonly mineCommodities = resource({ loader: () => this.wfs.commodityCounts(MINE_VIEW_LAYER) });
  // only the projects and deposits the layer draws
  protected readonly depositCommodities = resource({
    loader: () => this.wfs.commodityCounts(MINERAL_OCCURRENCE_VIEW_LAYER, DEPOSIT_TYPES_CQL),
  });

  protected patchDeposit(change: Partial<CommodityFilter>): void {
    this.state.depositFilter.update((f) => ({ ...f, ...change }));
  }

  protected patchMine(change: Partial<MineFilter>): void {
    this.state.mineFilter.update((f) => ({ ...f, ...change }));
  }

  protected toggleStatus<F extends { statuses: string[] }>(filter: WritableSignal<F>, key: string, on: boolean): void {
    filter.update((f) => ({
      ...f,
      statuses: on ? [...new Set([...f.statuses, key])] : f.statuses.filter((k) => k !== key),
    }));
  }

  protected legendUrl(def: LayerDef): string {
    const p = new URLSearchParams({
      service: 'WMS', version: '1.1.1', request: 'GetLegendGraphic', format: 'image/png',
      layer: def.wmsLayer ?? def.name, ...(def.wmsStyle ? { style: def.wmsStyle } : {}),
      legend_options: 'fontAntiAliasing:true;fontSize:11;forceLabels:on',
    });
    return `${WMS_URL}?${p.toString()}`;
  }
}
