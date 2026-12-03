# Parent and Child Occurrences

| | |
|---|---|
| **status** | ✅ complete |
| **updated** | 2026-12-03 |
| **code** | `StateService` (`childOccurrences`, `isolatedFamily`, `openIdentifier`), `info-panel.ts`, `map-view.ts` |

> ERML 3.0 links occurrences into hierarchies with `er:parent` and `er:child`. A project lists its
> deposits; the map can be filtered to one family.

---

## Behaviour

| Action | Result |
|--------|--------|
| Open an occurrence with children | "Children" lists them by name with their type; they appear on the map as purple points |
| Choose a child (list or map) | Opens it and centres the map |
| Several children under one click | "Children at this location" lists them to choose from |
| **Toggle only these children** | Hides the other layers, labels the children, fits the map to the family; the parent keeps a ring |
| Open a child while filtered | The filter stays ("Map filtered to … and its children"); *Show all map layers* clears it |
| Follow a **Parent** link | Opens the parent by its identifier |

## Data

Children come from the snapshot index: occurrences whose `parent` property equals the selected
occurrence's `gml:identifier`. That property is the export's reading of `er:parent/@xlink:href`. The
parent document also carries `er:child` links; both directions come from the same GeoPackage relation.

In the WFS version, children came from a separate simple-feature layer (`er:OccurrenceSummary`, filtered
by CQL on `parent_href`). That layer is no longer used by the UI.
