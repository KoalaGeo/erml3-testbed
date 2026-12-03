# Backlog

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> Work not yet started, grouped by theme.

---

## Showing More of ERML 3.0

| Item | Status | Notes |
|------|--------|-------|
| Resource estimates over time (tonnage and metal by category per statement year) | 💡 | Statements exist for several years per deposit |
| Compare JORC / NI 43-101 categories with UNFC classes side by side | 💡 | Both are in the data for some deposits |
| Dimension and orientation on the map at large scale (ellipse by length and width) | 💡 | `er:dimension`, `er:planarOrientation` |
| Production summary for a mine across its activities | 💡 | Products and recovery per activity |
| Fill the 15 empty properties ([coverage](../2-specification/erml-3.0-coverage.md#left-empty)) | 📋 | Generator change; the UI shows them automatically |

## Interoperability

| Item | Status | Notes |
|------|--------|-------|
| Deep links: one URL per feature (`#<gml:id>`) | 📋 | Hash keeps it static-host friendly |
| Resolve `example.org` identifiers to the feature in the UI | 💡 | A 404 page that redirects `id/<type>/<n>` to the hash |
| Download a filtered selection as GML (a `wfs:FeatureCollection`) or GeoJSON | 💡 | The writer handles single features already |
| JSON-LD context for the JSON encoding | 💡 | Maps property names to ERML URIs |
| GeoSciML Basic `GeologicUnit` hosts with their own ICS ages | 💡 | Would make host rocks first-class features |

## Quality

| Item | Status | Notes |
|------|--------|-------|
| Playwright smoke test in CI | 📋 | A local walkthrough covers 10 checks and screenshots |
| Unit tests for `dataset.ts` and `erml-gml.ts` | 📋 | Both run under Node type stripping |
| Font licence notice for the Noto glyph PBFs (SIL OFL 1.1) | 📋 | Add `ui/public/fonts/OFL.txt` |
| CJK glyphs for map labels | 💡 | Only needed if feature names move beyond Latin script; the ICS strip is SVG text |
| Lazy-load the occurrence file (4.9 MB, 210 KB gzipped) | 💡 | Fine for now |

## Status Legend

| Symbol | Meaning |
|--------|---------|
| ✅ | Complete |
| 🔄 | In progress |
| ⚠️ | Needs update or has a known problem |
| ❌ | Not started |
| 📋 | Planned |
| 💡 | Idea |
