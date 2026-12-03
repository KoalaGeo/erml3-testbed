# Current Focus

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> The test bed now runs from a committed, fully attributed synthetic ERML 3.0 dataset with no
> server. The next milestone is putting it in front of people: Pages enabled, and feedback from the
> ERML working group.

---

## Milestone: No-Server Showcase

| Task | Status | Notes |
|------|--------|-------|
| ERML 3.0 JSON encoding and class table | ✅ | [erml-json.md](../2-specification/erml-json.md) |
| Vocabularies from pinned CGI and ICS sources | ✅ | [vocabularies.md](../2-specification/vocabularies.md) |
| Synthetic dataset covering 35 classes, 152 properties | ✅ | [data-sources.md](../2-specification/data-sources.md) |
| GML writer and XSD validation of every feature in CI | ✅ | 770 documents |
| Showcase UI: colour by, SKOS filters, ICS strip, overviews, record, linked data, model, vocabularies | ✅ | [features](../3-features/README.md) |
| Remove GeoServer, export and mock WFS | ✅ | In history at `ef92991` |
| Docs, `CLAUDE.md` and skills | ✅ | |
| Enable Pages (Settings → Pages → Source: GitHub Actions) | ❌ | Repository owner |
| Merge to `main` and deploy | ❌ | |

## Open Questions

| Question | Options |
|----------|---------|
| Licence for the code and the generated data | None yet; vocabularies keep their CC BY 4.0 |
| Test bed vocabularies | Propose commodity importance, deposit type, waste type and product schemes to CGI, or point at existing ones (for example USGS deposit models) |
| A WFS view of the same data | Optional: a static WFS-like `GetFeature` per feature, or a separate GeoServer; the test bed itself stays static |

## Next

See the [backlog](backlog.md).
