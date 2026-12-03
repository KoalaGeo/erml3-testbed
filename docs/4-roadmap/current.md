# Current Focus

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> Static deployment is built. The next milestone is the first full snapshot from the real GeoPackage,
> published on GitHub Pages.

---

## Milestone: Static Deployment

| Task | Status | Notes |
|------|--------|-------|
| Export WFS output to per-feature GML + GeoJSON indexes (`tools/export_static.py`) | ✅ | Stdlib only, paged, atomic, deterministic |
| Mock WFS and fixture-based tests | ✅ | `tools/mock_wfs.py`, `tools/test_export.py` |
| Port the UI from OpenLayers/WMS/WFS to MapLibre and the snapshot | ✅ | Same panels and GML parser |
| SLD symbology ported to MapLibre expressions | ✅ | `config.ts` |
| Self-hosted label glyphs | ✅ | Noto Sans Medium, three ranges |
| GitHub Pages workflow | ✅ | `.github/workflows/pages.yml` |
| Docs, `CLAUDE.md` and skills | ✅ | |
| Enable Pages (Settings → Pages → Source: GitHub Actions) | ❌ | Repository owner |
| Run the export against real GeoServer and check paging | ❌ | Needs the GeoPackage; see [snapshot-export.md](../5-technical/snapshot-export.md) |
| Commit the full snapshot and deploy | ❌ | ~15,350 GML files; see the size question below |

## Open Questions

| Question | Options |
|----------|---------|
| Where does the full snapshot live? | Commit `ui/public/data` (simple, diffable, ~15,350 files) **or** attach it to a GitHub release and download it in the workflow (smaller repo, one more step) |
| Licence for the code | None yet; the data is GA CC BY 4.0 |
| Commit the generator scripts? | `tools/write_mappings.py` and the harvest scripts would make the GeoPackage and mappings reproducible |

## Next

See the [backlog](backlog.md).
