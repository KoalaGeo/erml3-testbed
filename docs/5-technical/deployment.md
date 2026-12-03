# Deployment

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> GitHub Actions builds the Angular app and publishes it, with the committed snapshot, to GitHub Pages.
> No server, no secrets.

---

## One-Time Setup

1. Repository **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Push to `main` (or run the workflow from the Actions tab).

The site appears at `https://<owner>.github.io/erml3-testbed/`.

## Workflow

`.github/workflows/pages.yml`:

| Step | Runs on | Purpose |
|------|---------|---------|
| `python3 tools/test_export.py` | push, PR | Export tests against the mock WFS |
| Snapshot check | push, PR | Warns if `ui/public/data/manifest.json` is missing or the snapshot is a sample |
| `npm ci` | push, PR | Node 22, npm cache |
| `actions/configure-pages` | push | Gives the base path (`/erml3-testbed`, or empty for a custom domain) |
| `npx ng build --base-href "${BASE_PATH}/"` | push, PR | PRs build with `/` |
| `upload-pages-artifact` + `deploy-pages` | push to `main`, manual | Publishes `ui/dist/erml-testbed/browser` |

Pull requests build and test but don't deploy. New pushes to `main` queue rather than cancel a deploy
in progress.

## Paths

Pages serves a project site under `/<repo>/`. The app builds every URL from `document.baseURI`
(`<base href>` set by `--base-href`), so data, fonts and the MapLibre worker resolve under that prefix.
Don't use root-relative paths (`/data/...`) in the UI.

## Custom Domain

Set it in Settings → Pages. `configure-pages` then returns an empty base path and the build uses `/`.

## Updating the Data

The site serves whatever is in `ui/public/data` at the deployed commit:

1. Run the export ([snapshot-export.md](snapshot-export.md)).
2. Commit `ui/public/data`.
3. Push to `main`.

## Size

| Content | Approx. |
|---------|---------|
| App bundle (JS + CSS) | 1.3 MB |
| GeoJSON indexes (full data) | a few MB |
| Per-feature GML (full data) | ~15,350 files |

All within Pages limits (1 GB site). If committing the GML files becomes a burden, the alternative is
a release asset fetched by the workflow (see [current.md](../4-roadmap/current.md)).

## Live Services

GeoServer isn't deployed. To offer live WFS/WMS as well, host GeoServer with the GeoPackage
separately; the static site does not depend on it.
