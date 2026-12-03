# Data Sources and Identifiers

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> Where the records come from, what is invented, and how features are identified.

---

## Sources

| Source | Content | Licence |
|--------|---------|---------|
| Geoscience Australia EarthResource WFS (ERML 2.0) | Every mineral occurrence (13,330, including deposit zones), mine (2,021) and mining activity (520) | © Geoscience Australia, CC BY 4.0 |
| GA `ama:ReservesAndResources` | Reserves and resources, remapped to `er:OreMeasureObservation` | © Geoscience Australia, CC BY 4.0 |
| Synthetic fill | Rock composition, exploration history, mining type, product type, mining waste, processing plants | Invented test data |

The harvest and the synthetic fill produced the GeoPackage that GeoServer reads. Neither script is in
this repository yet, so the GeoPackage cannot be rebuilt from it (see [CLAUDE.md](../../CLAUDE.md)).

### Synthetic content

ERML 3.0 has properties GA's ERML 2.0 service does not carry. Some are mandatory (`er:composition` is
1..*), so a schema-valid document needs a value. Synthetic values fill them so the model can be
exercised end to end. The UI tags each synthetic section `synthetic`; treat those values as fiction.

Processing plants exist in the synthetic data but are not mapped to ERML yet (see
[erml-3.0-coverage.md](erml-3.0-coverage.md)).

### Test fixtures

`tools/fixtures/*.xml` are hand-written, GeoServer-shaped GetFeature responses with invented names
(Lefroy Test Project, Alpha Deposit, ...). They drive `tools/test_export.py` and the sample snapshot.
They are neither GA data nor the synthetic fill.

---

## Identifiers

| Thing | Pattern | Example |
|-------|---------|---------|
| `gml:id` | `<type>.<local id>` | `mineraloccurrence.577352` |
| `gml:identifier` | `http://example.org/erml3-test/id/<type>/<local id>` | `http://example.org/erml3-test/id/mineraloccurrence/577352` |
| Nested types | dotted path from the owner | `commodity.577352.1.Au` (occurrence, rank, code) |
| Snapshot file | `gml/<Type>/<gml:id>.xml` | `gml/MineralOccurrence/mineraloccurrence.577352.xml` |

The `example.org` namespace is deliberate: these identifiers are never mistaken for GA's. The mappings
build `gml:identifier` from the id by replacing dots with slashes (`strReplace(id, '[.]', '/', true)`).

Commodity `gml:id`s sort by rank. The first-commodity SLD relies on this, because App-Schema chains
commodities in id order (see [known-issues.md](../5-technical/known-issues.md)).

Links between features are `xlink:href`s. `er:parent`, `er:child` and `er:resourceExtraction` carry
the target's `gml:identifier`, and the UI resolves parent and child links through the snapshot index.
`er:relatedMine`, `er:associatedMine` and `er:deposit` take their href from GeoPackage columns
(`href`, `associated_mine_href`, `deposit_href`) and are shown as text only.
