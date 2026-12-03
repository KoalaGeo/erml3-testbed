# Features Overview

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> What the MapLibre UI does with the ERML 3.0 snapshot. Every feature reads from `ui/public/data`;
> none needs a server.

---

## Feature Map

```
┌──────────── Menu: Layers · About ─────────────────────────── Search ────┐
├─────────────┬──────────────────────────────────────────┬────────────────┤
│ Layers      │                 Map                      │ Information    │
│  toggles    │  occurrences (circles, first commodity)  │  ERML 3.0 GML  │
│  opacity    │  mines (squares, latest status)          │  parsed: ids,  │
│  legend     │  activities (red squares, off)           │  commodities,  │
│  filter     │  children (purple, labelled when         │  ore estimates │
│ About       │  isolated) · selection ring              │  mines, ...    │
│  snapshot   │  click → identify                        │ Search results │
└─────────────┴──────────────────────────────────────────┴────────────────┘
```

---

## Feature Categories

### Map

| Feature | Description |
|---------|-------------|
| [Map and layers](map-and-layers.md) | MapLibre map, OSM basemap, three ERML layers with SLD-equivalent symbology and legends |
| Click identify | Click within 6 px; one feature opens, several are listed |

### Information

| Feature | Description |
|---------|-------------|
| [Feature information](feature-information.md) | The selected feature's ERML 3.0 content, parsed from its GML document |
| View ERML 3.0 GML | Opens the published document for the feature |

### Navigation

| Feature | Description |
|---------|-------------|
| [Search](search.md) | Case-insensitive name search over occurrences and mines |
| [Parent and child occurrences](parent-child-navigation.md) | Parent link, children list, map filtered to a family |

---

## Feature Status

| Feature | Status | Notes |
|---------|--------|-------|
| Map and layers | ✅ | MapLibre port of the OpenLayers/WMS map |
| Projects-and-deposits filter | ✅ | New: client-side, toggleable (was fixed in the WMS style) |
| Click identify | ✅ | From the GeoJSON index; no WFS round trip |
| Feature information | ✅ | Same parser and panel as the WFS version |
| View ERML 3.0 GML | ✅ | Static per-feature documents |
| Search | ✅ | Client-side; instant |
| Parent and child occurrences | ✅ | Children from the index |
| Sample / partial snapshot banner | ✅ | |
| Deep links (URL per feature) | 📋 | See backlog |
| Commodity filter, ore charts | 💡 | See backlog |

---

## Pages Summary

The UI is a single page with no router.

| Pane | Purpose | Status |
|------|---------|--------|
| Layers (left) | Layer toggles, opacity, legend, occurrence filter, basemap toggle | ✅ |
| About (left) | What the test bed is, data sources, snapshot details and links | ✅ |
| Information (right) | Selected feature or click results | ✅ |
| Search (right) | Name search and results | ✅ |
