---
name: erml-data
description: >-
  Change the synthetic ERML 3.0 dataset and the tools that make and check it: the class table
  (erml-schema.ts), the seeded generator, check-data, XSD validation of the written GML, and the
  vocabulary build from pinned CGI and ICS sources. Use when adding or filling an ERML property,
  adding features, provinces or deposit styles, adding a vocabulary scheme, or fixing a failing
  data check in CI.
---

# ERML Data

The dataset in `ui/public/data/` is generated and checked by four tools, all driven by the class
table in `ui/src/app/erml-schema.ts`. Nothing in the dataset is hand-edited.

## When to Use

- Adding a property to the class table or filling an empty one
- Changing how many features there are, where they are, or what they contain
- Adding a CGI scheme or a test bed scheme
- A CI step fails: `check-data`, `generate-data --check`, `build_vocabularies --check`, `validate-gml`

## Quick Reference

| Tool | Reads | Writes |
|------|-------|--------|
| `tools/build_vocabularies.py` | CGI SKOS RDF/XML (`ERML_FILES`, `CGI_FILES` at `GA_COMMIT`), ICS `chart.vocpub.ttl` at `ICS_COMMIT`, `tools/synthetic-vocabularies.json` | `ui/public/data/vocabularies.json` |
| `tools/generate-data.mjs` | `vocabularies.json`, the class table | the six `*.geojson` files |
| `tools/check-data.mjs` | dataset, vocabularies, class table | report; exit 1 on any error |
| `tools/validate-gml.mjs` | dataset, `erml-gml.ts`, `ui/public/schemas/erml-3.0/`, schema cache | report; exit 1 on any invalid document |

Generator layout (`tools/generate-data.mjs`, sections marked `// ----`):

| Section | Holds |
|---------|-------|
| deterministic randomness | `mulberry32(SEED)`, `between`, `pick`, `chance`, `weighted` |
| vocabularies | `term(href)` (throws if not in `vocabularies.json`), `cgi(scheme, slug)`, `syn(scheme, slug)`, `unitAt(ma, rank)` for ICS units |
| commodities and deposit styles | `COMMODITIES`, `PROFILES` (per deposit model: commodities, ore size, hosts, mining, processing, form, shape) and `PROVINCES` (bounding box, profile, host and ore ages in Ma) |
| mineral occurrences | composition, geologic history, exploration, dimension, orientations, estimates; `makeOccurrence()` |
| mineral systems | one per province cluster, linked both ways |
| mines and mining activities | `makeMine()` with statuses, names, activities, products, waste |
| processing plants and activities | plants per mine group, activities with feed, products and waste |
| output | one feature per line, sorted, written or compared (`--check`) |

## Rules

1. Never hand-edit `ui/public/data/`. Change the generator or the class table and regenerate.
2. Never invent a CGI or ICS URI; `term()` refuses anything not in `vocabularies.json`. If no
   community scheme exists, add one to `synthetic-vocabularies.json` and mark the property
   `synthetic: true` in the class table.
3. Properties go into `CLASSES` in XSD order; the GML writer follows the table, and `xmllint`
   rejects out-of-order elements.
4. Record both directions of every link (`reverse` in the class table); `check-data` enforces it.
5. Keep the run deterministic: all randomness through `rand()`, no `Date.now()`, no unordered
   iteration over `Set`s built from random input.
6. Ages: numeric bounds in Ma plus the ICS units that contain them (`unitAt`). Keep older ≥ younger.
7. Identifiers: `IDENTIFIER_BASE + <type>/<number>`; `gml:id` unique across the dataset.
8. `erml-schema.ts` and `erml-gml.ts` stay free of Angular and DOM (Node imports them).

## Workflow

```bash
# after changing the class table or the generator
node tools/generate-data.mjs
node tools/check-data.mjs
node tools/validate-gml.mjs                       # --limit 5 for a quick pass; --out DIR keeps the XML

# after changing vocabulary sources or test bed schemes
python3 tools/build_vocabularies.py --cache .vocab-cache
node tools/generate-data.mjs                      # titles come from the vocabularies
```

Then open the UI (`cd ui && npm start`): the Full record tab and the ERML model panel show new
properties with no UI change. Update `docs/2-specification/erml-3.0-coverage.md`.

## Failing checks

| Step | Usual cause |
|------|-------------|
| `check-data`: unknown key | Property missing from `CLASSES`, or misspelt in the generator |
| `check-data`: title differs | Label changed upstream; rebuild vocabularies, then regenerate |
| `check-data`: no inverse | A link added on one side only |
| `generate-data --check` | Generator changed without regenerating, or non-determinism |
| `build_vocabularies --check` | Script, pins or `synthetic-vocabularies.json` changed without a rebuild; rebuild and commit `vocabularies.json` |
| `validate-gml` | Element order (class table out of XSD order), missing mandatory property, wrong kind |

## Loading Files

| File | When to read |
|------|--------------|
| `docs/5-technical/data-tools.md` | Tool options and the model-change procedure |
| `docs/2-specification/erml-json.md` | Value kinds, links and the rules `check-data` enforces |
| `docs/2-specification/vocabularies.md` | Sources, pins and test bed schemes |
| `docs/2-specification/data-sources.md` | How the generator models provinces, deposits and the value chain |
| `.claude/skills/erml-3/SKILL.md` | Where a value belongs in ERML 3.0 |
