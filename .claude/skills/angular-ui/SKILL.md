---
name: angular-ui
description: >-
  Change the Angular 22 UI: panels, shared signal state, the snapshot data service and the ERML 3.0
  GML parser. Use when showing a new ERML property in the information pane, adding a panel or control,
  changing search or parent/child navigation, or fixing anything in ui/src/app that isn't map styling.
---

# Angular UI

Standalone, zoneless Angular 22 with signals. One page, no router. Reads only the static snapshot.

## When to Use

- Showing a new ERML property
- Adding or changing a panel, control or banner
- Search, selection, parent/child behaviour
- Loading or caching snapshot data

## Quick Reference

| File | Role |
|------|------|
| `state.service.ts` | Signals: panes, layers, selection, click hits, search, family filter; `open()`, `openIdentifier()` |
| `data.service.ts` | `snapshot` resource (manifest + GeoJSON → `refs`, `byId`, `childrenOf`); `feature(ref)` fetches + parses GML; `search()`; `url()` |
| `erml-gml.ts` | `parseFeatureCollection(xml)` → `FeatureInfo[]`; helpers `path`, `all`, `ref`, `qty`, `txt`, `period` |
| `models.ts` | View models (`MineralOccurrenceInfo`, `MineInfo`, `FeatureRef`, `Manifest`) |
| `info-panel.ts` | Renders a selected feature |
| `layers-panel.ts`, `about-panel.ts`, `search-panel.ts` | Other panes |
| `app.ts` / `app.html` / `app.scss` | Shell: banner, menu bar, notice, panes, footer |

Parser helpers work on direct children, by namespace URI:

```ts
const statuses = all(mine, 'er:status', 'er:MineStatus').map((s) => ({
  status: ref(path(s, 'er:status')),
  startDate: txt(path(s, 'er:startDate', 'gml:TimeInstant', 'gml:timePosition')),
}));
const grade = qty(path(cm, 'er:grade'));   // { value, uom }
```

## Showing a New ERML Property

1. Confirm it is in the GML (*View ERML 3.0 GML* on a feature). If not, map it first
   (`geoserver-app-schema` skill).
2. Add the field to the view model in `models.ts`.
3. Parse it in `erml-gml.ts` with `path`/`all`/`ref`/`qty`.
4. Render it in `info-panel.ts`; add the `synthetic` tag if the source is synthetic.
5. Update `docs/3-features/feature-information.md` and `docs/2-specification/erml-3.0-coverage.md`.

## Rules

1. Standalone components, inline templates and styles, `inject()`, `@if`/`@for`/`@switch`.
2. State in signals; derive with `computed`, react with `effect`. No zone.js.
3. URLs from `document.baseURI` (`DataService.url()`); never root-relative.
4. Parse GML by namespace and local name only.
5. Anything the UI needs must be in the snapshot; no calls to GeoServer.
6. Prettier: 100 columns, single quotes (`ui/.prettierrc`).
7. Check with `cd ui && npx ng build` and by clicking through the sample data (`npm start`).

## Loading Files

| File | When to read |
|------|--------------|
| `docs/3-features/*.md` | Behaviour of each feature |
| `docs/5-technical/architecture.md` | Component overview |
| `.claude/skills/erml-3/references/encoding.md` | GML shapes to parse |
| `.claude/skills/maplibre-map/SKILL.md` | Map changes |
