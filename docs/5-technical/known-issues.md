# Known Issues

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> Gaps in the model and vocabularies the test bed works around, and limits of the implementation.

---

## Model and vocabularies

| Issue | Workaround |
|-------|------------|
| No CGI vocabulary for `er:commodityImportance`, `er:mineralDepositType`, `er:associationType`, `er:wasteType`, `er:product` | Test bed schemes under `example.org`, tagged `synthetic` ([vocabularies.md](../2-specification/vocabularies.md)) |
| `er:commodityOfInterest` on a waste measure must point at an `er:Commodity` by `gml:id`, which lives in another feature (the deposit) | A `local` reference `"<identifier>#<gml:id>"`; the GML writes it as `xlink:href` |
| The ICS chart's plain Turtle (`chart.ttl`) lacks labels for some units (for example Lower Jurassic) | Read `chart.vocpub.ttl`, with `altLabel` as a fallback |
| Both directions of ERML associations are separate properties | The data records both; `check-data.mjs` checks they agree |

## Implementation

| Issue | Effect |
|-------|--------|
| Map label glyphs cover Latin ranges only (0–511, 8192–8447) | Feature names are Latin; ICS labels in other scripts appear in SVG and HTML, not on the map |
| `resource.geosciml.org` and `stratigraphy.org` may be unreachable from CI | Vocabularies come from pinned GitHub copies; term links in the UI still point at the canonical URIs |
| Node type stripping needs Node 22.18+ | Older Node fails to import `erml-schema.ts` |
| The schema crawl in `validate-gml.mjs` fetches 75 files on first run | Cached in `.cache/schemas` (and by `actions/cache` in CI) |
