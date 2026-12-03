import { DOCUMENT } from '@angular/common';
import { Injectable, inject, resource } from '@angular/core';
import type { Feature, FeatureCollection, Point } from 'geojson';

import { DATA_PATH, MINE, MINERAL_OCCURRENCE, MINING_ACTIVITY, TypeName } from './config';
import { parseFeatureCollection } from './erml-gml';
import { FeatureHit, FeatureRef, Manifest } from './models';

export type IndexCollection = FeatureCollection<Point, Record<string, unknown>>;

/** Everything the map and search need, loaded once from the snapshot. */
export interface Snapshot {
  manifest: Manifest;
  geojson: Record<TypeName, IndexCollection>;
  byId: Map<string, FeatureRef>;
  byIdentifier: Map<string, FeatureRef>;
  childrenOf: Map<string, FeatureRef[]>;
  refs: FeatureRef[];
}

/** Thrown when there is no manifest.json: the export has not been run. */
export class MissingSnapshotError extends Error {}

const EMPTY: IndexCollection = { type: 'FeatureCollection', features: [] };

/**
 * Reads the static ERML 3.0 snapshot written by tools/export_static.py
 * (contract: docs/2-specification/static-snapshot.md).
 *
 * The GeoJSON indexes drive drawing, clicking, search and parent/child navigation. Opening a
 * feature fetches its GML document and parses it with erml-gml.ts.
 */
@Injectable({ providedIn: 'root' })
export class DataService {
  private readonly base = new URL(DATA_PATH, inject(DOCUMENT).baseURI);
  private readonly features = new Map<string, Promise<FeatureHit>>();

  readonly snapshot = resource({ loader: () => this.load() });

  /** Absolute URL of a file in the snapshot. */
  url(path: string): string {
    return new URL(path, this.base).href;
  }

  /** The ERML 3.0 GML document for a feature (a one-member wfs:FeatureCollection). */
  gmlUrl(typeName: TypeName, gmlId: string): string | undefined {
    const dir = this.snapshot.value()?.manifest.layers[typeName]?.gml;
    return dir ? this.url(`${dir}${encodeURIComponent(gmlId)}.xml`) : undefined;
  }

  ref(gmlId: string): FeatureRef | undefined {
    return this.snapshot.value()?.byId.get(gmlId);
  }

  byIdentifier(identifier: string): FeatureRef | undefined {
    return this.snapshot.value()?.byIdentifier.get(identifier);
  }

  /** Occurrences whose er:parent is the given identifier, by name. */
  children(parentIdentifier: string): FeatureRef[] {
    return this.snapshot.value()?.childrenOf.get(parentIdentifier) ?? [];
  }

  /** Case-insensitive "contains" on names; mines also match any er:mineName. */
  search(text: string, typeNames: TypeName[], maxPerType = 25): FeatureRef[] {
    const needle = text.trim().toLocaleLowerCase();
    const snapshot = this.snapshot.value();
    if (!needle || !snapshot) return [];
    return typeNames.flatMap((typeName) => snapshot.refs
      .filter((ref) => ref.typeName === typeName &&
        [ref.name, ...(ref.names ?? [])].some((name) => name.toLocaleLowerCase().includes(needle)))
      .slice(0, maxPerType));
  }

  /** Load and parse a feature's ERML 3.0 document (cached). */
  feature(ref: Pick<FeatureRef, 'typeName' | 'gmlId'>): Promise<FeatureHit> {
    const cached = this.features.get(ref.gmlId);
    if (cached) return cached;
    const url = this.gmlUrl(ref.typeName, ref.gmlId);
    const request = (async (): Promise<FeatureHit> => {
      if (!url) throw new Error(`${ref.typeName} has no GML documents in this snapshot.`);
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${ref.gmlId}: HTTP ${response.status}`);
      const detail = parseFeatureCollection(await response.text())
        .find((feature) => feature.gmlId === ref.gmlId);
      if (!detail) throw new Error(`${ref.gmlId}: not found in its GML document.`);
      return { typeName: ref.typeName, gmlId: detail.gmlId, name: detail.name, lonLat: detail.lonLat, detail };
    })();
    request.catch(() => this.features.delete(ref.gmlId));
    this.features.set(ref.gmlId, request);
    if (this.features.size > 64) {
      this.features.delete(this.features.keys().next().value!);
    }
    return request;
  }

  private async load(): Promise<Snapshot> {
    const response = await fetch(this.url('manifest.json'));
    if (response.status === 404) throw new MissingSnapshotError('No data snapshot has been published yet.');
    if (!response.ok) throw new Error(`manifest.json: HTTP ${response.status}`);
    const manifest = await response.json() as Manifest;

    const typeNames = [MINERAL_OCCURRENCE, MINE, MINING_ACTIVITY] as const;
    const collections = await Promise.all(typeNames.map(async (typeName) => {
      const file = manifest.layers[typeName]?.geojson;
      if (!file) return EMPTY;
      const res = await fetch(this.url(file));
      if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
      return await res.json() as IndexCollection;
    }));
    const geojson = Object.fromEntries(typeNames.map((t, i) => [t, collections[i]])) as Record<TypeName, IndexCollection>;

    const refs = typeNames.flatMap((typeName) => geojson[typeName].features.map((f) => toRef(typeName, f)));
    const byId = new Map(refs.map((ref) => [ref.gmlId, ref]));
    const byIdentifier = new Map(refs.map((ref) => [ref.identifier, ref]));
    const childrenOf = new Map<string, FeatureRef[]>();
    for (const ref of refs) {
      if (ref.parent) childrenOf.set(ref.parent, [...(childrenOf.get(ref.parent) ?? []), ref]);
    }
    for (const list of childrenOf.values()) list.sort((a, b) => a.name.localeCompare(b.name));
    refs.sort((a, b) => a.name.localeCompare(b.name));
    return { manifest, geojson, byId, byIdentifier, childrenOf, refs };
  }
}

function toRef(typeName: TypeName, feature: Feature<Point, Record<string, unknown>>): FeatureRef {
  const p = feature.properties;
  const str = (key: string) => (typeof p[key] === 'string' ? p[key] as string : undefined);
  const [lon, lat] = feature.geometry.coordinates;
  return {
    typeName,
    gmlId: String(p['id']),
    identifier: str('identifier') ?? String(p['id']),
    name: str('name') ?? String(p['id']),
    lonLat: [lon, lat],
    type: str('type'),
    commodity: str('commodity'),
    parent: str('parent'),
    status: str('status'),
    names: Array.isArray(p['names']) ? p['names'] as string[] : undefined,
  };
}
