# Deployment

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> GitHub Actions checks the dataset, builds the Angular app and publishes it with the data to
> GitHub Pages. No server, no secrets.

---

## One-Time Setup

1. Repository **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Push to `main` (or run the workflow from the Actions tab).

The site appears at `https://<owner>.github.io/erml3-testbed/`.

## Workflow

`.github/workflows/pages.yml`:

| Step | Runs on | Purpose |
|------|---------|---------|
| `node tools/check-data.mjs` | push, PR | Dataset rules |
| `node tools/generate-data.mjs --check` | push, PR | Committed data equals a fresh run |
| `python3 tools/build_vocabularies.py --check` | push, PR | Vocabularies equal a fresh build from the pinned sources (needs raw.githubusercontent.com) |
| `node tools/validate-gml.mjs` | push, PR | Every feature valid ERML 3.0 GML; schemas cached with `actions/cache` |
| `npm ci` | push, PR | Node 22, npm cache |
| `actions/configure-pages` | push | Base path (`/erml3-testbed`, or empty for a custom domain) |
| `npx ng build --base-href "${BASE_PATH}/"` | push, PR | PRs build with `/` |
| `upload-pages-artifact` + `deploy-pages` | push to `main`, manual | Publishes `ui/dist/erml-testbed/browser` |

Pull requests check and build but don't deploy. New pushes to `main` queue rather than cancel a
deploy in progress.

## Paths

Pages serves a project site under `/<repo>/`. The app builds every URL from `document.baseURI`, so
data, schemas, fonts and the MapLibre worker resolve under that prefix. Don't use root-relative paths.

## Size

| Content | Raw | Gzipped |
|---------|-----|---------|
| App bundle (JS + CSS) | 1.47 MB | 0.41 MB |
| Dataset (six GeoJSON files) | 5.8 MB | 0.26 MB |
| `vocabularies.json` | 0.7 MB | 0.12 MB |
