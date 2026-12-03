---
name: document-writer
description: >-
  Write or update documentation in docs/, README.md or CLAUDE.md in this repository's style: numbered
  folders, a metadata table, a one-paragraph summary, tables over prose, status indicators. Use when
  adding a feature doc, updating status after a change, adding backlog items, recording a known issue,
  or keeping the coverage and snapshot specs in step with the code.
---

# Document Writer

## When to Use

- A feature changed or was completed
- Something published changed (ERML property, snapshot file or property)
- New work is planned
- A GeoServer quirk or workaround was found

## Quick Reference

| Folder | Holds |
|--------|-------|
| `docs/1-vision/` | Purpose, principles |
| `docs/2-specification/` | ERML 3.0 coverage, snapshot contract, data sources and identifiers |
| `docs/3-features/` | One file per UI feature + status table in `README.md` |
| `docs/4-roadmap/` | `current.md` (milestone), `backlog.md`, larger designs as new files |
| `docs/5-technical/` | Architecture, local development, App-Schema, export, deployment, known issues |

Page template:

```markdown
# Title

| | |
|---|---|
| **status** | ✅ complete |
| **updated** | YYYY-MM-DD |
| **code** | `ui/src/app/...` |

> One or two sentences: what this is and why it matters.

---

## Section

Tables for structured facts; short paragraphs for reasons.
```

Status indicators: ✅ complete · 🔄 in progress · ⚠️ needs update · ❌ not started · 📋 planned · 💡 idea

## What to Update

| Change | Docs |
|--------|------|
| Feature completed or changed | its file in `3-features/`, the table in `3-features/README.md`, `4-roadmap/` |
| ERML property added/removed in a mapping | `2-specification/erml-3.0-coverage.md` |
| ERML property shown in the UI | `3-features/feature-information.md`, coverage "Shown" column |
| Snapshot file, path or GeoJSON property | `2-specification/static-snapshot.md` (and `tools/test_export.py`) |
| GeoServer behaviour or workaround | `5-technical/known-issues.md` |
| Deployment | `5-technical/deployment.md` |
| New work | `4-roadmap/backlog.md` with a status; designs in a new `4-roadmap/` file |

## Style

1. Plain, direct sentences. Say what is true now; history only where it explains a choice.
2. Tables for anything with more than two facts of the same shape.
3. Name files and symbols in backticks; link docs relatively.
4. Mark synthetic data as synthetic; never imply GA published it.
5. Don't put personal names, emails or machine paths in docs.
6. Change the `updated` date on every page you edit.
7. Check links resolve (relative paths from the doc's folder).

## Loading Files

| File | When to read |
|------|--------------|
| `CLAUDE.md` | Documentation maintenance rules and key-files table |
| `docs/README.md` | Index and status overview to keep in step |
| `docs/3-features/feature-information.md` | Example feature doc |
