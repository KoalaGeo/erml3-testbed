# Search

| | |
|---|---|
| **status** | ✅ complete |
| **updated** | 2026-12-03 |
| **code** | `ui/src/app/search-panel.ts`, `DataService.search()` |

> Find mineral occurrences and mines by name, in the browser.

---

## Behaviour

- Case-insensitive "contains" match on `name`. Mines also match any of their other `er:mineName`
  values (the index's `names`), so a mine can be found by a former or alternative name.
- Scope: all, mineral occurrences only, or mines only.
- Up to 25 results per type, sorted by name. Mines are badged "Mine"; occurrences show their `er:type`.
- Choosing a result opens it in the Information pane and centres the map (zoom 9 or closer). The pane's
  "← Search results" link returns to the list; the query and results persist while you browse.

## Compared with the WFS version

The GeoServer version sent a `fes:PropertyIsLike` filter on `gml:name` (and
`er:mineName/er:MineName/er:mineName` for mines) per type. The static version searches the index the
export built from the same properties, so results match without a round trip.
