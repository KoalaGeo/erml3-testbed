# Principles

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> The rules that keep the test bed honest about the standard it demonstrates.

---

## 1. The standard is the interface

The JSON uses ERML element names and ERML structure, so it maps one to one onto ERML 3.0 GML. One
class table (`ui/src/app/erml-schema.ts`) drives the GML writer, the dataset checks and the record
view; there is no second model.

**Test:** every feature validates against the ERML 3.0 XSDs (`tools/validate-gml.mjs`, in CI).

## 2. Join, don't copy

Coded values are vocabulary URIs, not strings. Labels, definitions, hierarchy, ICS ages and colours
come from the published vocabularies, packed into `vocabularies.json` from pinned upstream commits.
The data's `title` must equal the vocabulary label (`tools/check-data.mjs`).

## 3. Honest data

- Every feature is synthetic, and the site says so in a banner.
- Identifiers are minted under `http://example.org/erml3-test/id/`.
- Values from test bed vocabularies (no community vocabulary exists) are tagged `synthetic`.
- Model gaps and workarounds are written down ([known-issues.md](../5-technical/known-issues.md)).

## 4. No server

The site is static files on GitHub Pages. Anything the UI needs is in `ui/public/`.

## 5. Reproducible output

`tools/generate-data.mjs` is seeded and deterministic, and CI fails if the committed data differs
from what it writes. `tools/build_vocabularies.py` reads pinned commits, and CI checks it too.

## 6. Small and readable

Standard-library Python, Node without dependencies for the tools, Angular without a component
library, MapLibre without a style server.
