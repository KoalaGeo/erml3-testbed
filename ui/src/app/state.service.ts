import { Injectable, computed, inject, signal } from '@angular/core';

import { LayerDef, OVERLAY_LAYERS } from './config';
import { DataService } from './data.service';
import { FeatureHit, FeatureRef } from './models';

export type LeftPane = 'layers' | 'about' | null;
export type RightPane = 'search' | 'info' | null;

/** Application state shared by the menu, panels and map (signals, so the zoneless app re-renders). */
@Injectable({ providedIn: 'root' })
export class StateService {
  private readonly data = inject(DataService);

  readonly leftPane = signal<LeftPane>('layers');
  readonly rightPane = signal<RightPane>(null);

  readonly basemapVisible = signal(true);
  readonly layers = signal<LayerDef[]>(OVERLAY_LAYERS.map((l) => ({ ...l })));
  /** Draw only er:type project and deposit occurrences (the GeoServer map style's filter). */
  readonly projectsAndDepositsOnly = signal(true);

  /** Features found at the last map click (several when points overlap). */
  readonly clickHits = signal<FeatureRef[]>([]);
  /** Feature shown in the information section. */
  readonly selected = signal<FeatureHit | null>(null);
  /** A feature's GML document is being fetched. */
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);
  /** Several children under one click: the user picks one. */
  readonly childChoices = signal<FeatureRef[]>([]);
  private openSequence = 0;

  /** Occurrences whose er:parent is the selected occurrence. */
  readonly childOccurrences = computed(() => {
    this.data.snapshot.value();  // recompute once the snapshot arrives
    const detail = this.selected()?.detail;
    return detail?.kind === 'MineralOccurrence' && detail.identifier ? this.data.children(detail.identifier) : [];
  });
  private readonly isolatedGroup = signal<{ parent: FeatureHit; children: FeatureRef[] } | null>(null);
  /** The parent/children group the map is filtered to, while the selection is part of it. */
  readonly isolatedFamily = computed(() => {
    const group = this.isolatedGroup();
    const hit = this.selected();
    if (!group || !hit) return null;
    return hit.gmlId === group.parent.gmlId || group.children.some((child) => child.gmlId === hit.gmlId) ? group : null;
  });

  /** Search state is kept here so it survives switching to the info section and back. */
  readonly searchText = signal('');
  readonly searchResults = signal<FeatureRef[] | null>(null);

  /** One-shot request for the map to centre on a location (lon/lat). */
  readonly zoomRequest = signal<{ lonLat: [number, number]; at: number } | null>(null);

  toggleLeft(pane: Exclude<LeftPane, null>): void {
    this.leftPane.update((cur) => (cur === pane ? null : pane));
  }

  toggleSearch(): void {
    this.rightPane.update((cur) => (cur === 'search' ? null : 'search'));
  }

  updateLayer(typeName: string, change: Partial<LayerDef>): void {
    this.layers.update((ls) => ls.map((l) => (l.typeName === typeName ? { ...l, ...change } : l)));
  }

  toggleChildrenOnly(): void {
    if (this.isolatedFamily()) {
      this.isolatedGroup.set(null);
      return;
    }
    const parent = this.selected();
    const children = this.childOccurrences();
    if (parent && children.length) {
      this.isolatedGroup.set({ parent, children });
    }
  }

  /** Show the result of a map click: open a single feature, or list several. */
  showClickHits(hits: FeatureRef[]): void {
    this.searchResults.set(null);  // the back link now leads to this click's features
    this.openSequence++;
    this.loading.set(false);
    this.loadError.set(null);
    this.childChoices.set([]);
    this.clickHits.set(hits);
    this.selected.set(null);
    this.rightPane.set('info');
    if (hits.length === 1) void this.open(hits[0], { keepHits: true });
  }

  /** Load a feature's ERML 3.0 document and show it, optionally centring the map on it. */
  async open(ref: FeatureRef, options: { zoom?: boolean; keepHits?: boolean } = {}): Promise<void> {
    const sequence = ++this.openSequence;
    this.childChoices.set([]);
    this.loadError.set(null);
    this.loading.set(true);
    this.rightPane.set('info');
    if (!options.keepHits) this.clickHits.set([]);
    if (options.zoom) this.zoomRequest.set({ lonLat: ref.lonLat, at: Date.now() });
    try {
      const hit = await this.data.feature(ref);
      if (sequence === this.openSequence) this.selected.set(hit);
    } catch (e) {
      if (sequence === this.openSequence) this.loadError.set(`Could not load ${ref.name}: ${e instanceof Error ? e.message : e}`);
    } finally {
      if (sequence === this.openSequence) this.loading.set(false);
    }
  }

  /** Open an occurrence by its identifier (er:parent and er:child xlink:href values). */
  openIdentifier(identifier: string): void {
    const ref = this.data.byIdentifier(identifier);
    if (ref) {
      void this.open(ref, { zoom: true });
    } else {
      this.loadError.set(`${identifier} is not in this snapshot.`);
    }
  }

  closeInfo(): void {
    this.openSequence++;
    this.isolatedGroup.set(null);
    this.childChoices.set([]);
    this.loading.set(false);
    this.loadError.set(null);
    this.selected.set(null);
    this.clickHits.set([]);
    this.rightPane.set(this.searchResults() ? 'search' : null);
  }
}
