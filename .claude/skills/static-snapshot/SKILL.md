---
name: static-snapshot
description: >-
  Run, change or debug tools/export_static.py, which turns GeoServer WFS output into the static ERML
  3.0 snapshot in ui/public/data (per-feature GML, GeoJSON indexes, manifest, XSDs) that the GitHub
  Pages site reads. Use when publishing new data, adding an index property, changing the snapshot
  layout, writing export tests, or regenerating the sample snapshot from fixtures.
---

# Static Snapshot

The snapshot is the contract between GeoServer (publisher) and the static site (presenter).

## When to Use

- Publishing data after a mapping change or a new GeoPackage
- Adding or changing a GeoJSON index property the UI needs
- The export fails (paging, axis order, counts)
- Regenerating the sample snapshot or editing fixtures

## Quick Reference

```bash
python3 tools/export_static.py                       # full export from :8088
python3 tools/export_static.py --max-features 200    # partial; UI shows a banner
python3 tools/export_static.py --page-size 0         # one request per type if paging misbehaves
python3 tools/test_export.py                         # tests (mock WFS, no GeoServer)

python3 tools/mock_wfs.py --port 8089 &              # sample snapshot from tools/fixtures
python3 tools/export_static.py --wfs http://127.0.0.1:8089/geoserver/ows --sample
```

```
ui/public/data/
├── manifest.json                 title, generated, sample, partial, source, layers{geojson,count,gml}, schema
├── mineral-occurrences.geojson   id, identifier, name, type, commodity, parent
├── mines.geojson                 id, identifier, name, status, names
├── mining-activities.geojson     id, identifier, name, type
├── gml/MineralOccurrence/<gml:id>.xml   one-member wfs:FeatureCollection
├── gml/Mine/<gml:id>.xml
└── schemas/erml-3.0/*.xsd
```

Index values are vocabulary **slugs** (last URI segment) taken from the GML:

| Property | From |
|----------|------|
| `type` | `er:type/@xlink:href` |
| `commodity` | `er:commodity/@xlink:href` of the lowest `er:commodityRank` |
| `parent` | `er:parent/@xlink:href` (full URI, matches the parent's `identifier`) |
| `status` | first `er:status/er:MineStatus/er:status/@xlink:href` |
| `names` | other `er:mineName` values, sorted |

## Rules

1. **Never hand-edit `ui/public/data`.** Change the export or the mappings and re-export.
2. **Indexes come from the GML**, never from the GeoPackage.
3. Every behaviour change has a test in `tools/test_export.py`; add fixture content in
   `tools/fixtures/` (synthetic, `example.org` ids) if a test needs it.
4. A file, path or property change also updates `docs/2-specification/static-snapshot.md` and
   `ui/src/app/data.service.ts` (and `models.ts` `FeatureRef`).
5. Output must stay deterministic: sorted by id, one GeoJSON feature per line, indented GML,
   namespace prefixes as GeoServer wrote them, no localhost URLs.
6. Standard library only, Python 3.10+.
7. Commit `ui/public/data` in the same commit as the change that caused it.

## Failure Guide

| Message | Meaning | Do |
|---------|---------|-----|
| "not paging this layer" | `startIndex` ignored | `--page-size 0`, raise `--timeout` |
| "reported N features but M were returned" | Paging dropped or duplicated features | `--page-size 0`; note it in known issues |
| "is not lon/lat" | Axis order changed for EPSG:4283 | Check GeoServer's `srsName` handling |
| "is not empty and has no manifest.json" | `--out` holds something other than a snapshot | Choose another `--out` |

## Loading Files

| File | When to read |
|------|--------------|
| `docs/2-specification/static-snapshot.md` | The full contract and tested invariants |
| `docs/5-technical/snapshot-export.md` | Options, steps, safety checks, paging caveat |
| `tools/export_static.py` | `LAYERS`, summarisers, writers |
| `tools/test_export.py` | Test patterns with `MockWFS` |
