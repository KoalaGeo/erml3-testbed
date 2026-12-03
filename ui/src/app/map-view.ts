import { DOCUMENT } from '@angular/common';
import {
  Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, signal, viewChild,
} from '@angular/core';
import type { FeatureCollection, Point } from 'geojson';
import {
  GeoJSONSource, LngLatBounds, Map as MapLibreMap, NavigationControl, PointLike, ScaleControl, setWorkerUrl,
} from 'maplibre-gl';

import {
  CLICK_TOLERANCE_PX, INITIAL_BOUNDS, MAPLIBRE_WORKER_PATH, MINERAL_OCCURRENCE, OVERLAY_LAYERS,
} from './config';
import { DataService, MissingSnapshotError } from './data.service';
import {
  BASEMAP_ID, CHILDREN_ID, CHILD_LABELS_ID, IMAGE_PIXEL_RATIO, SELECTION_ID, buildStyle, imageId,
  occurrenceFilter, squareImage,
} from './map-style';
import { FeatureRef } from './models';
import { StateService } from './state.service';

type Points = FeatureCollection<Point, Record<string, unknown>>;

@Component({
  selector: 'app-map-view',
  template: `
    <div #mapEl class="map"></div>
    @if (state.loading()) {
      <div class="busy" role="status">Loading…</div>
    }
    @if (snapshotProblem(); as problem) {
      <div class="problem" role="alert">
        <strong>{{ problem.title }}</strong>
        <p>{{ problem.detail }}</p>
      </div>
    }
  `,
  styles: `
    :host { position: absolute; inset: 0; display: block; }
    .map { position: absolute; inset: 0; }
    .busy {
      position: absolute; top: 0.6rem; left: 50%; transform: translateX(-50%);
      background: rgba(20, 30, 40, 0.85); color: #fff; padding: 0.3rem 0.8rem; border-radius: 4px;
      font-size: 0.85rem; pointer-events: none;
    }
    .problem {
      position: absolute; top: 1rem; left: 50%; transform: translateX(-50%); max-width: 26rem;
      background: #fff; border: 1px solid var(--line-strong); border-left: 4px solid var(--cgi-purple);
      border-radius: 4px; padding: 0.7rem 0.9rem; font-size: 0.88rem; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.12);
    }
    .problem p { margin: 0.3rem 0 0; }
  `,
})
export class MapView {
  protected readonly state = inject(StateService);
  private readonly data = inject(DataService);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');
  private readonly siteBase = new URL('.', inject(DOCUMENT).baseURI).href;

  private map?: MapLibreMap;
  /** true once the style has loaded and sources can take data */
  private readonly ready = signal(false);

  protected readonly snapshotProblem = computed(() => {
    const error = this.data.snapshot.error();
    if (!error) return null;
    return error instanceof MissingSnapshotError
      ? { title: 'No data snapshot yet', detail: 'Run tools/export_static.py against GeoServer to publish ui/public/data.' }
      : { title: 'Could not load the data snapshot', detail: error.message };
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    setWorkerUrl(new URL(MAPLIBRE_WORKER_PATH, this.siteBase).href);

    afterNextRender(() => {
      this.createMap();
      let fitted = false;
      // panes open and close around the map: keep the canvas sized to its container
      const ro = new ResizeObserver(() => {
        const map = this.map;
        if (!map) return;
        map.resize();
        const { clientWidth, clientHeight } = this.mapEl().nativeElement;
        if (!fitted && clientWidth > 0 && clientHeight > 0) {
          map.fitBounds(INITIAL_BOUNDS, { animate: false });
          fitted = true;
        }
      });
      ro.observe(this.host.nativeElement);
      destroyRef.onDestroy(() => {
        ro.disconnect();
        this.map?.remove();
      });
    });

    // snapshot → overlay sources
    effect(() => {
      const snapshot = this.data.snapshot.value();
      if (!this.ready() || !snapshot) return;
      for (const def of OVERLAY_LAYERS) {
        this.source(def.typeName)?.setData(snapshot.geojson[def.typeName]);
      }
    });

    effect(() => {
      const layers = this.state.layers();
      const isolated = !!this.state.isolatedFamily();
      if (!this.ready()) return;
      for (const def of layers) {
        this.map!.setLayoutProperty(def.typeName, 'visibility', def.visible && !isolated ? 'visible' : 'none');
        if (def.shape === 'circle') {
          this.map!.setPaintProperty(def.typeName, 'circle-opacity', def.opacity);
          this.map!.setPaintProperty(def.typeName, 'circle-stroke-opacity', def.opacity);
        } else {
          this.map!.setPaintProperty(def.typeName, 'icon-opacity', def.opacity);
        }
      }
      this.map!.setLayoutProperty(CHILD_LABELS_ID, 'visibility', isolated ? 'visible' : 'none');
    });

    effect(() => {
      const filter = occurrenceFilter(this.state.projectsAndDepositsOnly());
      if (this.ready()) this.map!.setFilter(MINERAL_OCCURRENCE, filter);
    });

    effect(() => {
      const visible = this.state.basemapVisible();
      if (this.ready()) this.map!.setLayoutProperty(BASEMAP_ID, 'visibility', visible ? 'visible' : 'none');
    });

    effect(() => {
      const req = this.state.zoomRequest();
      if (req && this.map) {
        this.map.easeTo({ center: req.lonLat, zoom: Math.max(this.map.getZoom(), 9), duration: 500 });
      }
    });

    // selection ring, plus the parent's while the map is filtered to its family
    effect(() => {
      const sel = this.state.selected();
      const parent = this.state.isolatedFamily()?.parent;
      if (!this.ready()) return;
      const marked = [sel, parent && parent.gmlId !== sel?.gmlId ? parent : null]
        .flatMap((hit) => (hit?.lonLat ? [hit.lonLat] : []));
      this.source(SELECTION_ID)?.setData(points(marked.map((lonLat) => ({ lonLat, props: {} }))));
    });

    effect(() => {
      const group = this.state.isolatedFamily();
      const children = group?.children ?? this.state.childOccurrences();
      if (!this.ready()) return;
      this.source(CHILDREN_ID)?.setData(points(children.map((c) => ({ lonLat: c.lonLat, props: { id: c.gmlId, name: c.name } }))));
    });

    effect(() => {
      const group = this.state.isolatedFamily();
      if (!group || !this.map) return;
      const positions = [...group.children.map((c) => c.lonLat), group.parent.lonLat]
        .filter((p): p is [number, number] => !!p);
      if (!positions.length) return;
      const bounds = positions.reduce((b, p) => b.extend(p), new LngLatBounds(positions[0], positions[0]));
      // extra room on the right: child labels sit to the right of their points
      this.map.fitBounds(bounds, { padding: { top: 36, bottom: 36, left: 36, right: 150 }, maxZoom: 12, duration: 300 });
    });
  }

  private createMap(): void {
    const map = new MapLibreMap({
      container: this.mapEl().nativeElement,
      style: buildStyle(this.siteBase),
      bounds: INITIAL_BOUNDS,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
    });
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    map.addControl(new NavigationControl({ showCompass: false }), 'top-left');
    map.addControl(new ScaleControl({ unit: 'metric' }), 'bottom-left');
    map.on('load', () => {
      for (const def of OVERLAY_LAYERS.filter((d) => d.shape === 'square')) {
        for (const cls of def.classes) {
          map.addImage(imageId(def, cls), squareImage(cls), { pixelRatio: IMAGE_PIXEL_RATIO });
        }
      }
      this.ready.set(true);
    });
    map.on('click', (e) => this.identify([e.point.x, e.point.y]));
    map.on('mousemove', (e) => {
      const hit = this.query([e.point.x, e.point.y], this.clickableLayers()).length > 0;
      map.getCanvas().style.cursor = hit ? 'pointer' : '';
    });
    this.map = map;
  }

  private source(id: string): GeoJSONSource | undefined {
    return this.map?.getSource<GeoJSONSource>(id);
  }

  /** Children first (they sit on top), then visible queryable overlays unless the map is filtered. */
  private clickableLayers(): string[] {
    if (this.state.isolatedFamily()) return [CHILDREN_ID];
    return [CHILDREN_ID, ...this.state.layers().filter((l) => l.visible && l.queryable).map((l) => l.typeName)];
  }

  /** Snapshot features drawn within the click tolerance of a pixel, topmost first, de-duplicated. */
  private query(pixel: [number, number], layers: string[]): { layer: string; ref: FeatureRef }[] {
    if (!this.ready() || !layers.length) return [];
    const t = CLICK_TOLERANCE_PX;
    const box: [PointLike, PointLike] = [[pixel[0] - t, pixel[1] - t], [pixel[0] + t, pixel[1] + t]];
    const seen = new Set<string>();
    return this.map!.queryRenderedFeatures(box, { layers }).flatMap((feature) => {
      const id = String(feature.properties['id']);
      const ref = this.data.ref(id);
      if (!ref || seen.has(id)) return [];
      seen.add(id);
      return [{ layer: feature.layer.id, ref }];
    });
  }

  private identify(pixel: [number, number]): void {
    const hits = this.query(pixel, this.clickableLayers());
    const children = hits.filter((h) => h.layer === CHILDREN_ID).map((h) => h.ref);
    if (children.length === 1) {
      void this.state.open(children[0], { zoom: true });
      return;
    }
    if (children.length > 1) {
      this.state.childChoices.set(children);
      this.state.rightPane.set('info');
      return;
    }
    if (this.state.isolatedFamily()) return;
    if (!this.state.layers().some((l) => l.visible && l.queryable)) return;
    this.state.showClickHits(hits.map((h) => h.ref).slice(0, 25));
  }
}

function points(items: { lonLat: [number, number]; props: Record<string, unknown> }[]): Points {
  return {
    type: 'FeatureCollection',
    features: items.map(({ lonLat, props }) => ({
      type: 'Feature', geometry: { type: 'Point', coordinates: lonLat }, properties: props,
    })),
  };
}
