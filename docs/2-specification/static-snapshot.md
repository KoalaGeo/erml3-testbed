# Static Snapshot Contract

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> The files `tools/export_static.py` writes and the UI reads. This is the only interface between the
> GeoServer publisher and the static site. Change it here, in the export, in `tools/test_export.py`
> and in `ui/src/app/data.service.ts` together.

---

## Layout

```
ui/public/data/                              served at <site>/data/
├── manifest.json
├── mineral-occurrences.geojson
├── mines.geojson
├── mining-activities.geojson
├── gml/
│   ├── MineralOccurrence/<gml:id>.xml       e.g. mineraloccurrence.577352.xml
│   └── Mine/<gml:id>.xml
└── schemas/erml-3.0/
    ├── earthresourceml.xsd
    ├── mine.xsd
    └── mineralOccurrence.xsd
```

`er:MiningActivity` has a map index but no per-feature documents: the layer is not clickable, and
each activity's full content is already inside its mine's document.

---

## manifest.json

```json
{
  "title": "ERML 3.0 Test Bed snapshot",
  "generated": "2026-12-03T12:00:00Z",
  "generator": "tools/export_static.py",
  "sample": false,
  "partial": false,
  "source": { "wfs": "http://127.0.0.1:8088/geoserver/ows", "srsName": "EPSG:4283" },
  "layers": {
    "er:MineralOccurrence": { "geojson": "mineral-occurrences.geojson", "count": 13330, "gml": "gml/MineralOccurrence/" },
    "er:Mine": { "geojson": "mines.geojson", "count": 2021, "gml": "gml/Mine/" },
    "er:MiningActivity": { "geojson": "mining-activities.geojson", "count": 520 }
  },
  "schema": "schemas/erml-3.0/earthresourceml.xsd"
}
```

| Field | Meaning |
|-------|---------|
| `generated` | UTC export time |
| `sample` | `true` when built from `tools/fixtures` (`--sample`); the UI shows a banner |
| `partial` | `true` when `--max-features` limited the export; the UI shows a banner |
| `source` | Where the GML came from and the output CRS requested |
| `layers.*.count` | Features in the GeoJSON index (features without a `gml:Point` are not counted) |
| `layers.*.gml` | Directory of per-feature documents, relative to the snapshot; absent if none |

The UI finds every other file through the manifest, so paths can change without UI changes as long
as the manifest is updated.

---

## GeoJSON indexes

One `FeatureCollection` per type. Geometry is a `Point` in lon/lat (from `srsName=EPSG:4283`, which
GeoServer writes lon-first), rounded to 6 decimals. Properties are derived from the feature's GML:

| Property | Types | Derived from | Used for |
|----------|-------|--------------|----------|
| `id` | all | `@gml:id` | joins index ↔ GML file; click resolution |
| `identifier` | all | `gml:identifier` | `er:parent` / `er:child` navigation |
| `name` | all | `gml:name` (falls back to identifier) | labels, search, lists |
| `type` | MineralOccurrence | slug of `er:type/@xlink:href` | projects-and-deposits filter, badges |
| `commodity` | MineralOccurrence | slug of the `er:Commodity` with the lowest `er:commodityRank` (document order breaks ties) | map colour |
| `parent` | MineralOccurrence | `er:parent/@xlink:href` (omitted if absent or nil) | children list |
| `status` | Mine | slug of the first `er:status/er:MineStatus/er:status/@xlink:href` (newest first) | map colour |
| `names` | Mine | other `er:mineName/er:MineName/er:mineName` values, sorted (omitted if none) | search |
| `type` | MiningActivity | slug of `er:miningType/@xlink:href` | not used yet |

A **slug** is the last path segment of a vocabulary URI. Slugs drop the vocabulary base, so classes in
`ui/src/app/config.ts` must not mix vocabularies that share a final segment.

Format rules: features sorted by `id`, one feature per line, compact JSON, UTF-8. This keeps
re-exports diffable.

---

## Per-feature GML documents

Each file is the feature as `GetFeature?typeNames=<type>&featureId=<gml:id>&srsName=EPSG:4283` would
return it: a WFS 2.0 `wfs:FeatureCollection` with one `wfs:member`.

| Compared with GeoServer's paged response | Why |
|------------------------------------------|-----|
| One member; `numberMatched="1" numberReturned="1"`; `next`/`previous` dropped | A standalone document per feature |
| `xsi:schemaLocation`: ERML points to `../../schemas/erml-3.0/earthresourceml.xsd`; WFS and GML to schemas.opengis.net; any other localhost location removed | Validates from the published site, with no GeoServer running |
| Indented with two spaces | Readable in the browser and in diffs |
| Namespace prefixes as GeoServer wrote them (`er`, `gml`, `gsmlb`, `swe`, `cit`, `gco`, `xlink`) | Reads like the WFS response |
| `timeStamp` of the page it came from | Provenance |

The feature element and everything inside it are GeoServer's output unchanged.

---

## Invariants (tested in tools/test_export.py)

1. Every `gml:id` appears once per type.
2. When GeoServer reports `numberMatched`, the export returns exactly that many features or fails.
3. A page that only repeats earlier features fails the export (GeoServer not paging).
4. The export replaces a previous snapshot atomically (written to `data.partial/`, then renamed), and
   refuses to replace a non-empty directory that has no `manifest.json`.
5. The output requests and records `srsName=EPSG:4283`.
