import {
  Component, DestroyRef, ElementRef, afterNextRender, effect, inject, viewChild,
} from '@angular/core';
import Feature from 'ol/Feature';
import OlMap from 'ol/Map';
import View from 'ol/View';
import { ScaleLine, defaults as defaultControls } from 'ol/control';
import { Point } from 'ol/geom';
import { boundingExtent } from 'ol/extent';
import ImageLayer from 'ol/layer/Image';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import { fromLonLat, toLonLat, transformExtent } from 'ol/proj';
import ImageWMS from 'ol/source/ImageWMS';
import OSM from 'ol/source/OSM';
import XYZ from 'ol/source/XYZ';
import VectorSource from 'ol/source/Vector';
import { unByKey } from 'ol/Observable';
import { Circle, Fill, Stroke, Style, Text } from 'ol/style';

import { CLICK_TOLERANCE_PX, INITIAL_EXTENT_LONLAT, MINERAL_OCCURRENCE_LAYER, WMS_URL } from './config';
import { ChildOccurrence } from './models';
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
  private osmLayer?: TileLayer<OSM>;
  private satelliteLayer?: TileLayer<XYZ>;
  private readonly overlays = new Map<string, ImageLayer<ImageWMS>>();
  private readonly marker = new VectorSource();
  private readonly childPoints = new VectorSource<Feature<Point>>();
  private childLayer?: VectorLayer<VectorSource<Feature<Point>>>;
  private clickSequence = 0;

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
      const isolated = !!this.state.isolatedFamily();
      for (const def of layers) {
        const layer = this.overlays.get(def.name);
        layer?.setVisible(def.visible && !isolated);
        layer?.setOpacity(def.opacity);
      }
    });

    effect(() => {
      // read both filters up front: the overlays don't exist on the first run
      const filters = { mine: this.state.mineCql(), deposit: this.state.depositCql() };
      for (const [name, layer] of this.overlays) {
        const source = layer.getSource();
        const cql = name === 'er:Mine' ? filters.mine : name === MINERAL_OCCURRENCE_LAYER ? filters.deposit : null;
        if (source && (source.getParams()['CQL_FILTER'] ?? null) !== cql) {
          source.updateParams({ CQL_FILTER: cql ?? undefined });
        }
      }
    });

    effect(() => {
      const basemap = this.state.basemap();
      this.osmLayer?.setVisible(basemap === 'osm');
      this.satelliteLayer?.setVisible(basemap === 'satellite');
    });

    effect(() => {
      const req = this.state.zoomRequest();
      const view = this.map?.getView();
      if (req && view) {
        view.animate({ center: fromLonLat(req.lonLat), zoom: Math.max(view.getZoom() ?? 4, 9), duration: 500 });
      }
    });

    effect(() => {
      const sel = this.state.selected();
      const parent = this.state.isolatedFamily()?.parent;
      this.marker.clear();
      if (sel?.lonLat) {
        this.marker.addFeature(new Feature(new Point(fromLonLat(sel.lonLat))));
      }
      if (parent?.lonLat && parent.gmlId !== sel?.gmlId) {
        this.marker.addFeature(new Feature(new Point(fromLonLat(parent.lonLat))));
      }
    });

    effect(() => {
      const occurrences = this.state.childOccurrences;
      const group = this.state.isolatedFamily();
      this.childPoints.clear();
      const children = group?.children ?? (occurrences.hasValue() ? occurrences.value() : []);
      for (const hit of children) {
        if (hit.lonLat) {
          this.childPoints.addFeature(new Feature({ geometry: new Point(fromLonLat(hit.lonLat)), hit }));
        }
      }
    });

    effect(() => {
      const group = this.state.isolatedFamily();
      if (!group || !this.map) return;
      const positions = [...group.children, group.parent].flatMap((hit) =>
        hit.lonLat ? [fromLonLat(hit.lonLat)] : []);
      if (positions.length) this.map.getView().fit(boundingExtent(positions), {
        padding: [36, 36, 36, 36], maxZoom: 12, duration: 300,
      });
    });
  }

  /** CQL_FILTER for an overlay's WMS layer, from the layer filters (null: unfiltered). */
  private layerCql(name: string): string | null {
    return name === 'er:Mine' ? this.state.mineCql() :
      name === MINERAL_OCCURRENCE_LAYER ? this.state.depositCql() : null;
  }

  private createMap(): void {
    this.osmLayer = new TileLayer({ source: new OSM(), visible: this.state.basemap() === 'osm' });
    this.satelliteLayer = new TileLayer({
      source: new XYZ({
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attributions: 'Imagery © <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a>, Maxar, Earthstar Geographics, and the GIS User Community',
        maxZoom: 19,
        crossOrigin: 'anonymous',
      }),
      visible: this.state.basemap() === 'satellite',
    });
    const overlayLayers = this.state.layers().map((def) => {
      const layer = new ImageLayer({
        source: new ImageWMS({
          url: WMS_URL,
          params: {
            LAYERS: def.wmsLayer ?? def.name, STYLES: def.wmsStyle ?? '', FORMAT: 'image/png', TRANSPARENT: true,
            ...(this.layerCql(def.name) ? { CQL_FILTER: this.layerCql(def.name) } : {}),
          },
          serverType: 'geoserver',
          ratio: 1,
        }),
        visible: def.visible && !this.state.isolatedFamily(),
        opacity: def.opacity,
      });
      layer.set('name', def.name);
      this.overlays.set(def.name, layer);
      return layer;
    });
    const childPointStyle = new Style({
      image: new Circle({
        radius: 6,
        fill: new Fill({ color: '#5b1eb3' }),
        stroke: new Stroke({ color: '#ffffff', width: 2 }),
        declutterMode: 'none',
      }),
    });
    const childLabel = new Text({
      font: '600 12px sans-serif',
      offsetX: 10,
      textAlign: 'left',
      fill: new Fill({ color: '#35115f' }),
      stroke: new Stroke({ color: '#ffffff', width: 3 }),
      padding: [2, 2, 2, 2],
    });
    const labelledChildStyles = [childPointStyle, new Style({ text: childLabel })];
    this.childLayer = new VectorLayer({
      source: this.childPoints,
      declutter: true,
      style: (feature) => {
        if (!this.state.isolatedFamily()) return childPointStyle;
        const child = feature.get('hit') as ChildOccurrence;
        childLabel.setText(child.name);
        return labelledChildStyles;
      },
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
      layers: [this.osmLayer, this.satelliteLayer, ...overlayLayers.reverse(), this.childLayer, markerLayer],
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
    this.map.on('moveend', () => {
      const size = this.map?.getSize();
      if (!size || !size[0] || !size[1]) return;
      const [w, s, e, n] = transformExtent(this.map!.getView().calculateExtent(size), 'EPSG:3857', 'EPSG:4326');
      this.state.viewExtent.set([Math.max(w, -180), Math.max(s, -90), Math.min(e, 180), Math.min(n, 90)]);
    });
  }

  private async identify(pixel: number[]): Promise<void> {
    const map = this.map;
    if (!map) return;
    const sequence = ++this.clickSequence;
    this.state.identifying.set(false);
    this.state.clearChildNavigation();
    const children = map.getFeaturesAtPixel(pixel, {
      layerFilter: (layer) => layer === this.childLayer,
      hitTolerance: CLICK_TOLERANCE_PX,
    }).map((feature) => feature.get('hit') as ChildOccurrence);
    if (children.length) {
      this.state.identifyError.set(null);
      this.state.rightPane.set('info');
      if (children.length === 1) {
        void this.state.openChild(children[0]);
      } else {
        this.state.childChoices.set(children);
      }
      return;
    }
    if (this.state.isolatedFamily()) return;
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
      const hits = await this.wfs.identify(queryable, bbox, {
        mineCql: this.state.mineCql(), depositCql: this.state.depositCql(),
      });
      if (sequence !== this.clickSequence) return;
      this.state.searchResults.set(null);  // the back link now leads to this click's features
      this.state.clickHits.set(hits);
      this.state.selected.set(hits.length === 1 ? hits[0] : null);
      this.state.rightPane.set('info');
    } catch (e) {
      if (sequence !== this.clickSequence) return;
      this.state.identifyError.set(e instanceof Error ? e.message : String(e));
      this.state.clickHits.set([]);
      this.state.selected.set(null);
      this.state.rightPane.set('info');
    } finally {
      if (sequence === this.clickSequence) this.state.identifying.set(false);
    }
  }
}
