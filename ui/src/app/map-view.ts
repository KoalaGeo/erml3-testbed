import {
  Component, DestroyRef, ElementRef, afterNextRender, effect, inject, viewChild,
} from '@angular/core';
import Feature from 'ol/Feature';
import OlMap from 'ol/Map';
import View from 'ol/View';
import { ScaleLine, defaults as defaultControls } from 'ol/control';
import { Point } from 'ol/geom';
import ImageLayer from 'ol/layer/Image';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import { fromLonLat, toLonLat, transformExtent } from 'ol/proj';
import ImageWMS from 'ol/source/ImageWMS';
import OSM from 'ol/source/OSM';
import VectorSource from 'ol/source/Vector';
import { unByKey } from 'ol/Observable';
import { Circle, Stroke, Style } from 'ol/style';

import { CLICK_TOLERANCE_PX, INITIAL_EXTENT_LONLAT, WMS_URL } from './config';
import { StateService } from './state.service';
import { WfsService } from './wfs.service';

@Component({
  selector: 'app-map-view',
  template: `
    <div #mapEl class="map"></div>
    @if (state.identifying()) {
      <div class="busy">Identifying…</div>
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
  `,
})
export class MapView {
  protected readonly state = inject(StateService);
  private readonly wfs = inject(WfsService);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');

  private map?: OlMap;
  private basemap?: TileLayer<OSM>;
  private readonly overlays = new Map<string, ImageLayer<ImageWMS>>();
  private readonly marker = new VectorSource();

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      this.createMap();
      // panes open and close around the map: keep the canvas sized to its container
      const ro = new ResizeObserver(() => this.map?.updateSize());
      ro.observe(this.host.nativeElement);
      destroyRef.onDestroy(() => {
        ro.disconnect();
        this.map?.setTarget(undefined);
      });
    });

    effect(() => {
      const layers = this.state.layers();
      for (const def of layers) {
        const layer = this.overlays.get(def.name);
        layer?.setVisible(def.visible);
        layer?.setOpacity(def.opacity);
      }
    });

    effect(() => this.basemap?.setVisible(this.state.basemapVisible()));

    effect(() => {
      const req = this.state.zoomRequest();
      const view = this.map?.getView();
      if (req && view) {
        view.animate({ center: fromLonLat(req.lonLat), zoom: Math.max(view.getZoom() ?? 4, 9), duration: 500 });
      }
    });

    effect(() => {
      const sel = this.state.selected();
      this.marker.clear();
      if (sel?.lonLat) {
        this.marker.addFeature(new Feature(new Point(fromLonLat(sel.lonLat))));
      }
    });
  }

  private createMap(): void {
    this.basemap = new TileLayer({ source: new OSM(), visible: this.state.basemapVisible() });
    const overlayLayers = this.state.layers().map((def) => {
      const layer = new ImageLayer({
        source: new ImageWMS({
          url: WMS_URL,
          params: { LAYERS: def.name, FORMAT: 'image/png', TRANSPARENT: true },
          serverType: 'geoserver',
          ratio: 1,
        }),
        visible: def.visible,
        opacity: def.opacity,
      });
      layer.set('name', def.name);
      this.overlays.set(def.name, layer);
      return layer;
    });
    const markerLayer = new VectorLayer({
      source: this.marker,
      // CGI purple ring with a white halo, visible on any symbol colour
      style: [
        new Style({ image: new Circle({ radius: 12, stroke: new Stroke({ color: '#ffffff', width: 6 }) }) }),
        new Style({ image: new Circle({ radius: 12, stroke: new Stroke({ color: '#5b1eb3', width: 3 }) }) }),
      ],
    });

    this.map = new OlMap({
      target: this.mapEl().nativeElement,
      layers: [this.basemap, ...overlayLayers.reverse(), markerLayer],
      controls: defaultControls().extend([new ScaleLine()]),
      view: new View({ center: fromLonLat([134, -27]), zoom: 4 }),
    });
    // fit to Australia once the map has a real size (the grid may not have laid out yet)
    const fitInitial = () => {
      const size = this.map?.getSize();
      if (!size || size[0] === 0 || size[1] === 0) return false;
      this.map!.getView().fit(transformExtent(INITIAL_EXTENT_LONLAT, 'EPSG:4326', 'EPSG:3857'), { size });
      return true;
    };
    if (!fitInitial()) {
      const key = this.map.on('change:size', () => {
        if (fitInitial()) unByKey(key);
      });
    }
    this.map.on('singleclick', (evt) => void this.identify(evt.pixel));
  }

  private async identify(pixel: number[]): Promise<void> {
    const map = this.map;
    if (!map) return;
    const queryable = this.state.layers().filter((l) => l.visible && l.queryable).map((l) => l.name);
    if (queryable.length === 0) return;

    // click tolerance box, in lon/lat (GDA94 and WGS84 differ by ~1.5 m, far below the tolerance)
    const t = CLICK_TOLERANCE_PX;
    const a = toLonLat(map.getCoordinateFromPixel([pixel[0] - t, pixel[1] + t]));
    const b = toLonLat(map.getCoordinateFromPixel([pixel[0] + t, pixel[1] - t]));
    const bbox: [number, number, number, number] = [a[0], a[1], b[0], b[1]];

    this.state.identifying.set(true);
    this.state.identifyError.set(null);
    try {
      const hits = await this.wfs.identify(queryable, bbox);
      this.state.searchResults.set(null);  // the back link now leads to this click's features
      this.state.clickHits.set(hits);
      this.state.selected.set(hits.length === 1 ? hits[0] : null);
      this.state.rightPane.set('info');
    } catch (e) {
      this.state.identifyError.set(e instanceof Error ? e.message : String(e));
      this.state.clickHits.set([]);
      this.state.selected.set(null);
      this.state.rightPane.set('info');
    } finally {
      this.state.identifying.set(false);
    }
  }
}
