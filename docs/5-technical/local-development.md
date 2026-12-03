# Local Development

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> Run the UI against the committed snapshot with Node alone. Run GeoServer only to change mappings or
> produce a new snapshot.

---

## UI Only

Needs Node 22 and npm.

```bash
cd ui && npm ci
cd ui && npm start           # http://localhost:4200, serves ui/public/data
```

To check the build as Pages serves it:

```bash
cd ui && npx ng build --base-href /erml3-testbed/
```

Serve `ui/dist/erml-testbed/browser` under an `/erml3-testbed/` path to try it (for example, symlink
it into an empty folder as `erml3-testbed` and run `python3 -m http.server` there).

## Sample Snapshot Without GeoServer

The mock WFS serves `tools/fixtures/` in GeoServer's shape:

```bash
python3 tools/mock_wfs.py --port 8089 &
python3 tools/export_static.py --wfs http://127.0.0.1:8089/geoserver/ows --sample
python3 tools/test_export.py
```

The UI shows a "sample snapshot" banner for this output.

## GeoServer

### Prerequisites

| Need | Where |
|------|-------|
| Maven + JDK 17+ | to build the WAR (`geoserver/pom.xml`, GeoServer 3.0.2 with App-Schema) |
| `erml3.gpkg` | from the maintainer; not in the repository |
| `runtime/jre/Contents/Home` | a JRE in macOS bundle layout (gitignored) |
| `runtime/geoserver/start.jar` | a Jetty distribution (gitignored) |

`tools/run_geoserver.sh` is written for macOS. On Linux, edit `JAVA_HOME` in the script or symlink a
JRE to `runtime/jre/Contents/Home`.

### Point GeoServer at your GeoPackage

Two files hold absolute paths from the maintainer's machine. Change both:

| File | Key |
|------|-----|
| `geoserver_data/app-schema.properties` | `erml.gpkg` |
| `geoserver_data/workspaces/er/OccurrenceSummary/datastore.xml` | `database` |

Don't commit your local paths.

### Build and run

```bash
mvn -f geoserver/pom.xml clean package
tools/run_geoserver.sh       # http://127.0.0.1:8088/geoserver, PORT=... to change
```

The data directory uses GeoServer's default security configuration. Keep it on 127.0.0.1 (the script
binds there) and don't expose it.

### Export a snapshot

```bash
python3 tools/export_static.py --max-features 200   # quick partial check
python3 tools/export_static.py                      # full export
```

See [snapshot-export.md](snapshot-export.md).

## Dev Server Proxy

`ui/proxy.conf.json` forwards `/geoserver/**` to `127.0.0.1:8088`. The UI no longer calls it, but it
lets you open GeoServer responses on the dev server's origin while comparing them with the snapshot.
