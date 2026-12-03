# Backlog

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> Work not yet started, grouped by theme. ERML 3.0 can carry much more than the UI shows; most of
> these items surface it.

---

## Showing More of ERML 3.0

| Item | Status | Notes |
|------|--------|-------|
| Commodity filter using every commodity, not just the first | 💡 | Needs a `commodities` array in the MO index; MapLibre `in` expression |
| Ore estimate chart (tonnage and grade by category over time) | 💡 | Data is already in each MO document |
| Mine status timeline | 💡 | `er:status` carries start and end dates |
| Show `er:commodityImportance`, `er:cutOffGrade`, `er:includesReserves`, product `er:recovery` | 📋 | Published, parsed fields missing; see [coverage](../2-specification/erml-3.0-coverage.md) |
| Map `er:ProcessingPlant` (synthetic) | 💡 | No GA source; would need GeoPackage tables |
| Mining activities as a clickable layer with an info view | 💡 | Index exists; no GML documents are written for activities yet |

## Navigation and Sharing

| Item | Status | Notes |
|------|--------|-------|
| Deep links: one URL per feature (`#MineralOccurrence/<id>`) | 📋 | Hash keeps it static-host friendly |
| Mine ↔ occurrence links (`er:relatedMine`, `er:deposit`) navigable | 💡 | Currently text; hrefs come from GeoPackage columns, so verify they resolve first |

## Data and Publishing

| Item | Status | Notes |
|------|--------|-------|
| First full snapshot | 📋 | [current.md](current.md) |
| Validate every snapshot GML document against the ERML 3.0 XSDs in CI | 📋 | `xmllint --schema` on a sample, or all on release |
| Commit `tools/write_mappings.py` and the harvest scripts | 📋 | Mapping headers already point at it |
| Relative GeoPackage paths (`app-schema.properties`, `OccurrenceSummary/datastore.xml`) | 📋 | Today both are absolute |
| Snapshot as a release asset instead of committed files | 💡 | Decide in [current.md](current.md) |
| Vector tiles (PMTiles) for the indexes | 💡 | Only if the GeoJSON grows past a few MB; not needed at 16k points |

## Quality

| Item | Status | Notes |
|------|--------|-------|
| Unit tests for `erml-gml.ts` against fixture GML | 📋 | Fixtures already exist in `tools/fixtures/` |
| Playwright smoke test in CI | 💡 | A local script covered 18 checks during the port |
| Font licence notice for the Noto glyph PBFs (SIL OFL 1.1) | 📋 | Add `ui/public/fonts/OFL.txt` |
| Remove the unused `er:OccurrenceSummary` layer, or document its use | 💡 | The UI no longer reads it |

## Status Legend

| Symbol | Meaning |
|--------|---------|
| ✅ | Complete |
| 🔄 | In progress |
| ⚠️ | Needs update or has a known problem |
| ❌ | Not started |
| 📋 | Planned |
| 💡 | Idea |
