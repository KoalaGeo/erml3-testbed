import { Injectable, computed, inject, resource, signal } from '@angular/core';

import {
  DepositFilter, LayerDef, MineFilter, NO_DEPOSIT_FILTER, NO_MINE_FILTER, OVERLAY_LAYERS, depositFilterCql, mineFilterCql,
} from './config';
import { ChildOccurrence, FeatureHit } from './models';
import { WfsService } from './wfs.service';

export type LeftPane = 'layers' | 'about' | null;
export type RightPane = 'search' | 'info' | null;

export type Basemap = 'osm' | 'satellite' | 'none';

/** Application state shared by the menu, panels and map (signals, so the zoneless app re-renders). */
@Injectable({ providedIn: 'root' })
export class StateService {
  readonly leftPane = signal<LeftPane>('layers');
  readonly rightPane = signal<RightPane>(null);

  readonly basemap = signal<Basemap>('osm');
  readonly layers = signal<LayerDef[]>(OVERLAY_LAYERS.map((l) => ({ ...l })));
  /** Status / commodity filter on the Mines layer (drawn and clicked through erl:MineView). */
  readonly mineFilter = signal<MineFilter>(NO_MINE_FILTER);
  readonly mineCql = computed(() => mineFilterCql(this.mineFilter()));
  /** Commodity filter on the deposits layer (drawn and clicked through erl:MineralOccurrenceView). */
  readonly depositFilter = signal<DepositFilter>(NO_DEPOSIT_FILTER);
  readonly depositCql = computed(() => depositFilterCql(this.depositFilter()));

  /** Features found at the last map click (several when points overlap). */
  readonly clickHits = signal<FeatureHit[]>([]);
  readonly identifying = signal(false);
  readonly identifyError = signal<string | null>(null);
  /** Feature shown in the information section. */
  readonly selected = signal<FeatureHit | null>(null);
  readonly childChoices = signal<ChildOccurrence[]>([]);
  readonly loadingChild = signal(false);
  readonly childError = signal<string | null>(null);
  private childRequest = 0;
  private readonly wfs = inject(WfsService);
  readonly childOccurrences = resource({
    params: () => {
      const detail = this.selected()?.detail;
      return detail?.kind === 'MineralOccurrence' ? detail : undefined;
    },
    loader: ({ params }) => this.wfs.findChildOccurrences(params),
  });
  private readonly isolatedGroup = signal<{ parent: FeatureHit; children: ChildOccurrence[] } | null>(null);
  readonly isolatedFamily = computed(() => {
    const group = this.isolatedGroup();
    const hit = this.selected();
    if (!group || !hit) return null;
    const detail = hit.detail;
    return hit.gmlId === group.parent.gmlId ||
      (detail.kind === 'MineralOccurrence' &&
        group.children.some((child) => child.identifier === detail.identifier))
      ? group : null;
  });

  toggleChildrenOnly(): void {
    if (this.isolatedFamily()) {
      this.isolatedGroup.set(null);
      return;
    }
    const parent = this.selected();
    if (parent && this.childOccurrences.hasValue() && this.childOccurrences.value().length) {
      this.isolatedGroup.set({ parent, children: this.childOccurrences.value() });
    }
  }

  /** Search state is kept here so it survives switching to the info section and back. */
  readonly searchText = signal('');
  readonly searchResults = signal<FeatureHit[] | null>(null);

  /** Map view extent, lon/lat [west, south, east, north] (set by the map on every move). */
  readonly viewExtent = signal<[number, number, number, number] | null>(null);
  /** The menu bar's Analyse Resources dialog is open. */
  readonly areaAnalysisOpen = signal(false);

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
    this.clearChildNavigation();
    this.selected.set(hit);
    this.rightPane.set('info');
    if (zoom && hit.lonLat) {
      this.zoomRequest.set({ lonLat: hit.lonLat, at: Date.now() });
    }
  }

  async openChild(child: ChildOccurrence): Promise<void> {
    const selection = this.selected();
    this.clearChildNavigation();
    const request = this.childRequest;
    this.loadingChild.set(true);
    try {
      const hit = await this.wfs.findMineralOccurrence(child.identifier);
      if (request !== this.childRequest || selection !== this.selected() || this.rightPane() !== 'info') return;
      if (hit) {
        this.clickHits.set([]);
        this.select(hit, true);
      } else {
        this.childError.set('This child is unavailable in the local dataset.');
      }
    } catch {
      if (request === this.childRequest) this.childError.set('Could not load the child. Try again.');
    } finally {
      if (request === this.childRequest) this.loadingChild.set(false);
    }
  }

  clearChildNavigation(): void {
    this.childRequest++;
    this.childChoices.set([]);
    this.loadingChild.set(false);
    this.childError.set(null);
  }

  closeInfo(): void {
    this.isolatedGroup.set(null);
    this.clearChildNavigation();
    this.selected.set(null);
    this.clickHits.set([]);
    this.rightPane.set(this.searchResults() ? 'search' : null);
  }
}
