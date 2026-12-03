import { Component, inject } from '@angular/core';

import { WMS_URL } from './config';
import { StateService } from './state.service';

@Component({
  selector: 'app-layers-panel',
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
            <img class="legend" [src]="legendUrl(layer.name)" [alt]="'Legend for ' + layer.title" />
          }
        </li>
      }
      <li>
        <label class="toggle">
          <input type="checkbox" [checked]="state.basemapVisible()"
                 (change)="state.basemapVisible.set($any($event.target).checked)" />
          <span>Basemap (OpenStreetMap)</span>
        </label>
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
    .legend { display: block; margin: 0.5rem 0 0 1.6rem; max-width: calc(100% - 1.6rem); }
  `,
})
export class LayersPanel {
  protected readonly state = inject(StateService);

  protected legendUrl(layer: string): string {
    const p = new URLSearchParams({
      service: 'WMS', version: '1.1.1', request: 'GetLegendGraphic', format: 'image/png', layer,
      legend_options: 'fontAntiAliasing:true;fontSize:11;forceLabels:on',
    });
    return `${WMS_URL}?${p.toString()}`;
  }
}
