# Known Issues

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> GeoServer behaviour, workarounds and gaps worth knowing before changing mappings or the export.

---

## GeoServer and App-Schema

| Issue | Workaround | Where |
|-------|------------|-------|
| BBOX filters on these App-Schema layers return correct results only when the request uses `srsName=EPSG:4283` | Every request uses `EPSG:4283` (which also gives lon/lat axis order) | `export_static.py` `SRS_NAME` |
| WMS style validation rejects the predicate `er:Commodity[er:commodityRank=1]` ("attribute … not found in the layer"), although WFS filters accept it | The SLD uses positional `er:commodityDescription[1]`; commodity `gml:id`s are built to sort by rank (`commodity.<mo>.<rank>.<code>`) and App-Schema chains them in id order | `erml_mineraloccurrence_first_commodity.sld` |
| App-Schema paging (`startIndex`) is untested on the full data | The export detects repeated pages and count mismatches; `--page-size 0` fetches in one request | [snapshot-export.md](snapshot-export.md) |
| Mappings are read when the store loads | Restart GeoServer after editing a mapping | |

## Repository Gaps

| Gap | Effect |
|-----|--------|
| `erml3.gpkg` not committed | GeoServer can't run from a fresh clone |
| Absolute GeoPackage paths in `app-schema.properties` and `OccurrenceSummary/datastore.xml` | Must be edited per machine |
| `tools/write_mappings.py` not committed, though every mapping names it | Mappings are edited by hand for now |
| Harvest and synthetic-fill scripts not committed | The GeoPackage can't be rebuilt |
| Old code cited `docs/upstream-geotools-appschema-geopkg-bbox.md` for the BBOX issue; the file was never committed | The workaround above is all that is recorded |
| `tools/run_geoserver.sh` expects a macOS JRE layout | Adjust `JAVA_HOME` on other systems |

## Security

The data directory uses GeoServer's default security configuration. It is for local use on
127.0.0.1 only; don't expose it without changing the admin credentials and master password.

## Snapshot and UI

| Issue | Notes |
|-------|-------|
| The committed snapshot may be the sample | The UI shows a banner; the workflow warns |
| OSM raster tiles need network access to `tile.openstreetmap.org` | Basemap can be turned off in Layers |
| `er:OccurrenceSummary` layer is published but unused | Kept for comparison with the WFS-era UI |
| `er:relatedMine`, `er:associatedMine`, `er:deposit` hrefs come from GeoPackage columns | Shown as text, not links, until verified to resolve |
| Noto glyph PBFs have no licence notice yet | SIL OFL 1.1; add `ui/public/fonts/OFL.txt` |
