import { Injectable, signal } from '@angular/core';

import { LayerDef, OVERLAY_LAYERS } from './config';
import { FeatureHit } from './models';

export type LeftPane = 'layers' | 'about' | null;
export type RightPane = 'search' | 'info' | null;

/** Application state shared by the menu, panels and map (signals, so the zoneless app re-renders). */
@Injectable({ providedIn: 'root' })
export class StateService {
  readonly leftPane = signal<LeftPane>('layers');
  readonly rightPane = signal<RightPane>(null);

  readonly basemapVisible = signal(true);
  readonly layers = signal<LayerDef[]>(OVERLAY_LAYERS.map((l) => ({ ...l })));

  /** Features found at the last map click (several when points overlap). */
  readonly clickHits = signal<FeatureHit[]>([]);
  readonly identifying = signal(false);
  readonly identifyError = signal<string | null>(null);
  /** Feature shown in the information section. */
  readonly selected = signal<FeatureHit | null>(null);

  /** Search state is kept here so it survives switching to the info section and back. */
  readonly searchText = signal('');
  readonly searchResults = signal<FeatureHit[] | null>(null);

  /** One-shot request for the map to centre on a location (lon/lat). */
  readonly zoomRequest = signal<{ lonLat: [number, number]; at: number } | null>(null);

  toggleLeft(pane: Exclude<LeftPane, null>): void {
    this.leftPane.update((cur) => (cur === pane ? null : pane));
  }

  toggleSearch(): void {
    this.rightPane.update((cur) => (cur === 'search' ? null : 'search'));
  }

  updateLayer(name: string, change: Partial<LayerDef>): void {
    this.layers.update((ls) => ls.map((l) => (l.name === name ? { ...l, ...change } : l)));
  }

  /** Show a feature in the information section, optionally centring the map on it. */
  select(hit: FeatureHit, zoom = false): void {
    this.selected.set(hit);
    this.rightPane.set('info');
    if (zoom && hit.lonLat) {
      this.zoomRequest.set({ lonLat: hit.lonLat, at: Date.now() });
    }
  }

  closeInfo(): void {
    this.selected.set(null);
    this.clickHits.set([]);
    this.rightPane.set(this.searchResults() ? 'search' : null);
  }
}
