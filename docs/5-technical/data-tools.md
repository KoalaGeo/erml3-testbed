# Data Tools

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> The four tools that make and check the dataset. All run in CI; none has dependencies beyond Node
> 22.18+, Python 3.10+, curl and xmllint.

---

## Summary

| Tool | Does | CI step |
|------|------|---------|
| `tools/build_vocabularies.py` | Builds `vocabularies.json` from pinned CGI and ICS sources and `synthetic-vocabularies.json` | `--check` |
| `tools/generate-data.mjs` | Writes the six GeoJSON files (seeded, deterministic) | `--check` |
| `tools/check-data.mjs` | Checks the data against the class table and the vocabularies | always |
| `tools/validate-gml.mjs` | Writes every feature as GML with the UI's writer and validates it against the ERML 3.0 XSDs | always |

## Order

```bash
python3 tools/build_vocabularies.py --cache .vocab-cache   # only when sources or schemes change
node tools/generate-data.mjs                               # after changing the generator or the class table
node tools/check-data.mjs
node tools/validate-gml.mjs
```

## Changing the model

1. Add or change the property in `CLASSES` in `ui/src/app/erml-schema.ts`, in its XSD position.
2. Produce it in `tools/generate-data.mjs` (terms through `term()`, `cgi()` or `syn()`).
3. If it needs a new CGI scheme, add the file to `build_vocabularies.py` and rebuild; if no scheme
   exists, add one to `synthetic-vocabularies.json` and mark the property `synthetic: true`.
4. Run the four tools. The record view, model explorer and GML view pick it up without UI changes;
   curated sections need `overviews.ts`.
5. Update [erml-3.0-coverage.md](../2-specification/erml-3.0-coverage.md) and, if the encoding
   changed, [erml-json.md](../2-specification/erml-json.md).

## validate-gml.mjs

| Option | Default | |
|--------|---------|---|
| `--cache DIR` | `.cache/schemas` | Imported OGC and ISO schemas (75 files), fetched once |
| `--out DIR` | temporary | Keep the GML documents |
| `--limit N` | all | First N features per type |

Schemas come from `schemas.opengis.net`, `schemas.isotc211.org` and `www.w3.org`, or GitHub mirrors
when those hosts are unreachable; an XML catalog then lets `xmllint --nonet` run offline.

## generate-data.mjs

| Option | |
|--------|---|
| (none) | Write `ui/public/data/*.geojson` |
| `--check` | Exit 1 if a fresh run differs from the committed files |

The generator reads `vocabularies.json`, so a term that is not published stops the run.
