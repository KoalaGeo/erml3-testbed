# Snapshot Export

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> `tools/export_static.py` reads GeoServer's WFS and writes the static snapshot in `ui/public/data`.
> Standard library only. The contract it writes is in
> [static-snapshot.md](../2-specification/static-snapshot.md).

---

## Running

```bash
tools/run_geoserver.sh &                              # GeoServer on :8088
python3 tools/export_static.py --max-features 200     # quick check: partial snapshot, UI shows a banner
python3 tools/export_static.py                        # full export
git add ui/public/data && git commit                  # with the change that caused it
```

| Option | Default | Meaning |
|--------|---------|---------|
| `--wfs` | `http://127.0.0.1:8088/geoserver/ows` | WFS endpoint |
| `--out` | `ui/public/data` | Snapshot directory |
| `--schemas` | `geoserver_data/www/schemas/erml-3.0` | XSDs copied into the snapshot |
| `--page-size` | 500 | Features per request; `0` fetches each type in one request |
| `--max-features` | none | Per-type cap; marks the snapshot `partial` |
| `--timeout` | 600 s | Per request |
| `--sample` | off | Marks the snapshot as synthetic sample data |
| `--quiet` | off | No progress output |

## What It Does

For each layer in `LAYERS` (`er:MineralOccurrence`, `er:Mine`, `er:MiningActivity`):

1. `GetFeature` with `resultType=hits` to learn `numberMatched`.
2. Pages with `startIndex`/`count` and `srsName=EPSG:4283`.
3. For each feature, writes `gml/<Type>/<gml:id>.xml` (MO and Mine only). This is the feature inside a
   one-member `wfs:FeatureCollection`, with GeoServer's namespace prefixes, indented, and with a
   `schemaLocation` pointing at `../../schemas/erml-3.0/earthresourceml.xsd`.
4. Summarises the feature into a GeoJSON point (id, identifier, name and type-specific properties).

Then it writes the GeoJSON indexes (sorted by id, one feature per line), copies the XSDs, writes
`manifest.json`, and swaps the staging directory `data.partial/` into place.

## Safety Checks

| Check | Failure message points to |
|-------|---------------------------|
| A page repeats only features already seen | GeoServer isn't paging this layer: use `--page-size 0` |
| Total ≠ `numberMatched` | Paging lost or duplicated features |
| A coordinate outside lon/lat range | GeoServer's axis order for `EPSG:4283` changed |
| Feature without `gml:id` | Mapping problem |
| `--out` is a non-empty directory without `manifest.json` | Refuses to replace something that isn't a snapshot |
| OWS exception or HTTP error | Message from GeoServer |

A failed export leaves the previous snapshot in place.

## Paging Caveat

Paging has been tested against the mock WFS, not against GeoServer App-Schema on the full GeoPackage.
App-Schema paging without `sortBy` relies on a stable natural order; the duplicate and count checks
catch the failure modes. If either fires, use `--page-size 0` (three large requests: allow a generous
`--timeout`).

## Changing the Export

1. Change `tools/export_static.py`.
2. Add or update a test in `tools/test_export.py` (it runs the export against `tools/mock_wfs.py`).
3. If a file, path or GeoJSON property changes, update
   [static-snapshot.md](../2-specification/static-snapshot.md) and `ui/src/app/data.service.ts`.
4. Regenerate the sample (`--sample` against the mock WFS) or the real snapshot, and commit it.

## Sample Snapshot

```bash
python3 tools/mock_wfs.py --port 8089 &
python3 tools/export_static.py --wfs http://127.0.0.1:8089/geoserver/ows --sample
```

The fixtures in `tools/fixtures/` are synthetic and say so; the identifiers are under `example.org`.
