# Principles

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> The rules that keep the test bed honest about the standard it demonstrates.

---

## 1. The standard is the interface

The UI reads ERML 3.0 GML as GeoServer wrote it. The GeoJSON indexes that drive the map are derived
from that GML by the export, never read from the GeoPackage. A property that is not in the published
document does not exist for the UI.

**Test:** could another ERML 3.0 publisher's WFS output drive this UI? It should, after an export.

## 2. Publisher and presenter are separate

GeoServer publishes; the website is static. The snapshot is the only thing that crosses from one to
the other, and its contract is written down ([static-snapshot.md](../2-specification/static-snapshot.md)).
This keeps the public site cheap, fast and safe: no Java, no database, no admin console online.

## 3. Honest data

- Synthetic content is labelled `synthetic` wherever it appears.
- Identifiers are minted under `http://example.org/erml3-test/id/`, never under GA's namespace.
- A sample or partial snapshot says so in a banner.
- Known GeoServer limitations are documented, not hidden ([known-issues.md](../5-technical/known-issues.md)).

## 4. One meaning for each symbol

The GeoServer SLDs and the MapLibre symbology in `ui/src/app/config.ts` express the same rules: same
classes, colours and sizes. A change to one is a change to both.

## 5. Reproducible output

The export is deterministic: features sorted by `gml:id`, one GeoJSON feature per line, indented GML.
A re-export after a mapping change produces a reviewable diff of exactly what changed in the published
standard.

## 6. Small and readable

Standard-library Python, Angular without a component library, MapLibre without a style server. Someone
evaluating ERML should be able to read the whole consumer in an afternoon.
