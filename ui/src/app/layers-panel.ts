import { Component, inject } from '@angular/core';

import { MINERAL_OCCURRENCE } from './config';
import { StateService } from './state.service';

@Component({
  selector: 'app-layers-panel',
  template: `
    <h2>Layers</h2>
    <ul class="layers">
      @for (layer of layersTopFirst(); track layer.typeName) {
        <li>
          <label class="toggle">
            <input type="checkbox" [checked]="layer.visible"
                   (change)="state.updateLayer(layer.typeName, { visible: $any($event.target).checked })" />
            <span>{{ layer.title }}</span>
          </label>
          <div class="meta">
            <code>{{ layer.typeName }}</code>
            @if (!layer.queryable) { <span class="note">not clickable</span> }
          </div>
          @if (layer.visible) {
            <label class="opacity">
              Opacity
              <input type="range" min="0" max="1" step="0.05" [value]="layer.opacity"
                     (input)="state.updateLayer(layer.typeName, { opacity: +$any($event.target).value })" />
            </label>
            @if (layer.typeName === mineralOccurrence) {
              <label class="option">
                <input type="checkbox" [checked]="state.projectsAndDepositsOnly()"
                       (change)="state.projectsAndDepositsOnly.set($any($event.target).checked)" />
                Projects and deposits only
              </label>
            }
            <ul class="legend" [attr.aria-label]="'Legend for ' + layer.title">
              @for (cls of layer.classes; track cls.key) {
                <li>
                  <span class="slot"><span class="swatch" [class.square]="layer.shape === 'square'"
                        [style.background]="cls.fill" [style.border-color]="cls.stroke"
                        [style.width.px]="cls.size" [style.height.px]="cls.size"></span></span>
                  {{ cls.title }}
                </li>
              }
            </ul>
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
    .layers > li { padding: 0.6rem 0; border-bottom: 1px solid var(--line); }
    .toggle { display: flex; gap: 0.5rem; align-items: center; font-weight: 600; cursor: pointer; }
    .meta { margin: 0.2rem 0 0 1.6rem; font-size: 0.78rem; color: var(--muted); display: flex; gap: 0.5rem; }
    .note { font-style: italic; }
    .opacity, .option { display: flex; gap: 0.5rem; align-items: center; margin: 0.4rem 0 0 1.6rem; font-size: 0.8rem; }
    .opacity input[type="range"] { flex: 1; }
    .legend { list-style: none; margin: 0.5rem 0 0 1.6rem; padding: 0; font-size: 0.74rem; }
    .legend li { display: flex; align-items: center; gap: 0.45rem; min-height: 1.15rem; }
    .slot { flex: none; width: 16px; display: flex; justify-content: center; }
    .swatch { box-sizing: border-box; border: 1px solid; border-radius: 50%; }
    .swatch.square { border-radius: 0; }
  `,
})
export class LayersPanel {
  protected readonly state = inject(StateService);
  protected readonly mineralOccurrence = MINERAL_OCCURRENCE;

  /** The map draws OVERLAY_LAYERS bottom to top; list the top layer first, like the map shows it. */
  protected layersTopFirst() {
    return [...this.state.layers()].reverse();
  }
}
