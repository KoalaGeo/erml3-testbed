#!/usr/bin/env python3
"""Export a static ERML 3.0 snapshot from GeoServer for the MapLibre UI.

GeoServer App-Schema stays the publisher of ERML 3.0. This script pages through WFS 2.0
GetFeature for each feature type the UI shows and writes a snapshot that any static host
(GitHub Pages) can serve:

    <out>/manifest.json                        what was exported, when and from where
    <out>/mineral-occurrences.geojson          one point per er:MineralOccurrence (map + search index)
    <out>/mines.geojson                        one point per er:Mine
    <out>/mining-activities.geojson            one point per er:MiningActivity
    <out>/gml/MineralOccurrence/<gml:id>.xml   one wfs:FeatureCollection per feature: GeoServer's ERML 3.0
    <out>/gml/Mine/<gml:id>.xml                (namespace prefixes kept, indented, schemaLocation made relative)
    <out>/schemas/erml-3.0/*.xsd               the ERML 3.0 schemas the GML points at

The GeoJSON properties are derived from the ERML 3.0 GML, not read from the GeoPackage, so the
map shows what the standard says. The data contract is described in docs/2-specification/static-snapshot.md.

Standard library only. Run from anywhere:

    python3 tools/export_static.py                         # GeoServer on 127.0.0.1:8088
    python3 tools/export_static.py --max-features 200      # quick partial export
"""
from __future__ import annotations

import argparse
import io
import json
import math
import re
import shutil
import sys
import time
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable, Iterator
from urllib.error import URLError
from urllib.parse import urlencode, urlparse
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent

NS = {
    'wfs': 'http://www.opengis.net/wfs/2.0',
    'gml': 'http://www.opengis.net/gml/3.2',
    'er': 'http://xmlns.earthresourceml.org/EarthResource/3.0',
    'gsmlb': 'http://www.opengis.net/gsml/4.1/GeoSciML-Basic',
    'swe': 'http://www.opengis.net/swe/2.0',
    'xlink': 'http://www.w3.org/1999/xlink',
    'xsi': 'http://www.w3.org/2001/XMLSchema-instance',
    'cit': 'http://standards.iso.org/iso/19115/-3/cit/1.0',
    'gco': 'http://standards.iso.org/iso/19115/-3/gco/1.0',
}
GML_ID = f'{{{NS["gml"]}}}id'
XLINK_HREF = f'{{{NS["xlink"]}}}href'
XSI_NIL = f'{{{NS["xsi"]}}}nil'
XSI_SCHEMA_LOCATION = f'{{{NS["xsi"]}}}schemaLocation'

# Lon/lat output. The UI and the App-Schema BBOX workaround both rely on this srsName.
SRS_NAME = 'EPSG:4283'

# Canonical schema locations written into the per-feature documents in place of GeoServer-local ones.
CANONICAL_SCHEMAS = {
    NS['wfs']: 'http://schemas.opengis.net/wfs/2.0/wfs.xsd',
    NS['gml']: 'http://schemas.opengis.net/gml/3.2.1/gml.xsd',
}
LOCAL_HOSTS = {'localhost', '127.0.0.1', '::1'}
EXCEPTION_TAGS = {
    '{http://www.opengis.net/ows/1.1}ExceptionReport',
    '{http://www.opengis.net/ows/2.0}ExceptionReport',
    '{http://www.opengis.net/ogc}ServiceExceptionReport',
}


class ExportError(RuntimeError):
    """A problem the person running the export has to fix."""


# ---------------------------------------------------------------- GML helpers

def text(el: ET.Element | None) -> str | None:
    value = el.text.strip() if el is not None and el.text else ''
    return value or None


def href(el: ET.Element | None) -> str | None:
    if el is None or el.get(XSI_NIL) == 'true':
        return None
    return el.get(XLINK_HREF) or None


def slug(uri: str | None) -> str | None:
    """Last path segment of a vocabulary URI: .../commodity-code/gold -> gold."""
    if not uri:
        return None
    return re.split(r'[/#]', uri.rstrip('/'))[-1] or None


def point(el: ET.Element, *shape_paths: str) -> list[float] | None:
    """[lon, lat] of the first gml:Point found under any of the shape paths."""
    for shape_path in shape_paths:
        for pos in el.findall(f'{shape_path}/gml:Point/gml:pos', NS):
            values = (pos.text or '').split()
            if len(values) < 2:
                continue
            lon, lat = float(values[0]), float(values[1])
            if not (-180 <= lon <= 180 and -90 <= lat <= 90):
                raise ExportError(
                    f'{el.get(GML_ID)}: position "{pos.text}" is not lon/lat. '
                    f'The export requests srsName={SRS_NAME}; check GeoServer still writes lon lat for it.')
            return [round(lon, 6), round(lat, 6)]
    return None


# ---------------------------------------------------------------- per-type summaries (GeoJSON properties)

def summarise_mineral_occurrence(el: ET.Element) -> dict:
    props: dict = base_properties(el)
    if type_slug := slug(href(el.find('er:type', NS))):
        props['type'] = type_slug
    # First commodity = lowest er:commodityRank, document order breaking ties (as the SLDs do).
    ranked = []
    for order, commodity in enumerate(el.findall('er:commodityDescription/er:Commodity', NS)):
        try:
            rank = float(text(commodity.find('er:commodityRank', NS)) or 'inf')
        except ValueError:
            rank = math.inf
        if code := slug(href(commodity.find('er:commodity', NS))):
            ranked.append((rank, order, code))
    if ranked:
        props['commodity'] = min(ranked)[2]
    if parent := href(el.find('er:parent', NS)):
        props['parent'] = parent
    return props


def summarise_mine(el: ET.Element) -> dict:
    props: dict = base_properties(el)
    # er:status is ordered newest first by the build, so the first is the most recent.
    if status := slug(href(el.find('er:status/er:MineStatus/er:status', NS))):
        props['status'] = status
    names = [text(n) for n in el.findall('er:mineName/er:MineName/er:mineName', NS)]
    if aliases := sorted({n for n in names if n and n != props['name']}):
        props['names'] = aliases
    return props


def summarise_mining_activity(el: ET.Element) -> dict:
    props: dict = base_properties(el)
    if mining_type := slug(href(el.find('er:miningType', NS))):
        props['type'] = mining_type
    return props


def base_properties(el: ET.Element) -> dict:
    gml_id = el.get(GML_ID) or ''
    identifier = text(el.find('gml:identifier', NS))
    return {'id': gml_id, 'identifier': identifier, 'name': text(el.find('gml:name', NS)) or identifier or gml_id}


@dataclass(frozen=True)
class Layer:
    type_name: str
    geojson: str
    gml_dir: str | None  # None: map points only, no per-feature documents
    summarise: Callable[[ET.Element], dict]
    shape_paths: tuple[str, ...]


LAYERS = (
    Layer('er:MineralOccurrence', 'mineral-occurrences.geojson', 'gml/MineralOccurrence',
          summarise_mineral_occurrence, ('gsmlb:occurrence/gsmlb:MappedFeature/gsmlb:shape',)),
    Layer('er:Mine', 'mines.geojson', 'gml/Mine',
          summarise_mine, ('er:occurrence/er:MiningFeatureOccurrence/er:shape',)),
    Layer('er:MiningActivity', 'mining-activities.geojson', None,
          summarise_mining_activity, ('er:occurrence/er:MiningFeatureOccurrence/er:shape',)),
)


# ---------------------------------------------------------------- WFS client

@dataclass
class Options:
    wfs: str
    out: Path
    schemas: Path
    page_size: int = 500
    max_features: int = 0
    timeout: float = 600
    sample: bool = False
    quiet: bool = False


def log(options: Options, message: str) -> None:
    if not options.quiet:
        print(message, file=sys.stderr, flush=True)


def fetch(options: Options, params: dict[str, str]) -> bytes:
    url = f'{options.wfs}{"&" if "?" in options.wfs else "?"}{urlencode(params)}'
    request = Request(url, headers={'User-Agent': 'erml3-testbed-export'})
    for attempt in range(3):
        try:
            with urlopen(request, timeout=options.timeout) as response:
                return response.read()
        except (URLError, TimeoutError, ConnectionError) as error:
            if attempt == 2:
                raise ExportError(f'GET {url} failed: {error}. Is GeoServer running (tools/run_geoserver.sh)?') from error
            time.sleep(2 ** attempt)
    raise AssertionError('unreachable')


def parse_collection(data: bytes) -> ET.Element:
    """Parse a GetFeature response, registering its namespace prefixes so output keeps them."""
    events = ET.iterparse(io.BytesIO(data), events=('start-ns',))
    for _, (prefix, uri) in events:
        if prefix and not re.fullmatch(r'ns\d+', prefix):
            ET.register_namespace(prefix, uri)
    root = events.root  # type: ignore[attr-defined]
    if root.tag in EXCEPTION_TAGS:
        message = ' '.join(t.strip() for t in root.itertext() if t.strip())
        raise ExportError(f'GeoServer returned an exception: {message}')
    if root.tag != f'{{{NS["wfs"]}}}FeatureCollection':
        raise ExportError(f'Expected a WFS 2.0 FeatureCollection, got {root.tag}')
    return root


def number_matched(root: ET.Element) -> int | None:
    value = root.get('numberMatched', 'unknown')
    return int(value) if value.isdigit() else None


def get_features(options: Options, type_name: str) -> Iterator[tuple[ET.Element, ET.Element]]:
    """Yield (collection, feature) for every feature of a type, paging with startIndex/count."""
    base = {'service': 'WFS', 'version': '2.0.0', 'request': 'GetFeature',
            'typeNames': type_name, 'srsName': SRS_NAME}
    total = number_matched(parse_collection(fetch(options, {**base, 'resultType': 'hits'})))
    if total is None:  # numberMatched="unknown": page until a short page
        limit = options.max_features or None
    else:
        limit = min(total, options.max_features) if options.max_features else total
    if limit == 0:
        return
    seen: set[str] = set()
    start = 0
    while True:
        params = dict(base)
        if options.page_size:
            count = options.page_size if limit is None else min(options.page_size, limit - len(seen))
            params.update(count=str(count), startIndex=str(start))
        elif options.max_features:
            params.update(count=str(options.max_features))
        collection = parse_collection(fetch(options, params))
        members = [m[0] for m in collection.findall('wfs:member', NS) if len(m)]
        fresh = 0
        for feature in members:
            gml_id = feature.get(GML_ID)
            if not gml_id:
                raise ExportError(f'{type_name}: a feature has no gml:id')
            if gml_id in seen:
                continue
            seen.add(gml_id)
            fresh += 1
            yield collection, feature
        log(options, f'  {type_name}: {len(seen)}{f"/{limit}" if limit else ""}')
        if not options.page_size:
            break
        if members and not fresh:
            raise ExportError(
                f'{type_name}: page at startIndex={start} only repeated earlier features, so GeoServer is '
                'not paging this layer. Re-run with --page-size 0 to fetch each type in one request.')
        start += len(members)
        if len(members) < count or (limit is not None and len(seen) >= limit):
            break
    if total is not None and not options.max_features and len(seen) != total:
        raise ExportError(f'{type_name}: GeoServer reported {total} features but {len(seen)} were returned.')


# ---------------------------------------------------------------- writers

def feature_schema_location(collection: ET.Element, depth: int) -> str:
    """xsi:schemaLocation for a per-feature document: ERML relative to the snapshot, no GeoServer-local URLs."""
    tokens = collection.get(XSI_SCHEMA_LOCATION, '').split()
    pairs = dict(zip(tokens[0::2], tokens[1::2]))
    pairs.setdefault(NS['wfs'], '')
    pairs[NS['er']] = '../' * depth + 'schemas/erml-3.0/earthresourceml.xsd'
    result = []
    for namespace, location in pairs.items():
        location = CANONICAL_SCHEMAS.get(namespace, location)
        if namespace != NS['er'] and (not location or urlparse(location).hostname in LOCAL_HOSTS):
            continue
        result.append(f'{namespace} {location}')
    return ' '.join(result)


def write_feature_document(path: Path, collection: ET.Element, feature: ET.Element, depth: int) -> None:
    """The feature wrapped as GetFeature?featureId=<gml:id> would return it."""
    doc = ET.Element(f'{{{NS["wfs"]}}}FeatureCollection', {
        'numberMatched': '1', 'numberReturned': '1',
        'timeStamp': collection.get('timeStamp', ''),
        XSI_SCHEMA_LOCATION: feature_schema_location(collection, depth),
    })
    ET.SubElement(doc, f'{{{NS["wfs"]}}}member').append(feature)
    ET.indent(doc, space='  ')  # readable in the browser and in git diffs
    ET.ElementTree(doc).write(path, encoding='UTF-8', xml_declaration=True)


def write_geojson(path: Path, features: list[dict]) -> None:
    """One feature per line, sorted by gml:id, so re-exports diff cleanly."""
    features.sort(key=lambda f: f['properties']['id'])
    with path.open('w', encoding='utf-8') as out:
        out.write('{"type":"FeatureCollection","features":[\n')
        out.write(',\n'.join(json.dumps(f, ensure_ascii=False, separators=(',', ':')) for f in features))
        out.write('\n]}\n')


def export_layer(options: Options, staging: Path, layer: Layer) -> dict:
    log(options, f'{layer.type_name}')
    gml_dir = staging / layer.gml_dir if layer.gml_dir else None
    if gml_dir:
        gml_dir.mkdir(parents=True)
    depth = layer.gml_dir.count('/') + 1 if layer.gml_dir else 0
    features, unplaced = [], 0
    for collection, feature in get_features(options, layer.type_name):
        props = layer.summarise(feature)
        if gml_dir:
            write_feature_document(gml_dir / f'{props["id"]}.xml', collection, feature, depth)
        coordinates = point(feature, *layer.shape_paths)
        if coordinates is None:
            unplaced += 1
            continue
        features.append({'type': 'Feature', 'geometry': {'type': 'Point', 'coordinates': coordinates},
                         'properties': props})
    if unplaced:
        log(options, f'  {layer.type_name}: {unplaced} feature(s) without a gml:Point are not on the map')
    write_geojson(staging / layer.geojson, features)
    entry: dict = {'geojson': layer.geojson, 'count': len(features)}
    if layer.gml_dir:
        entry['gml'] = f'{layer.gml_dir}/'
    return entry


def check_replaceable(out: Path) -> None:
    if out.exists() and any(out.iterdir()) and not (out / 'manifest.json').is_file():
        raise ExportError(f'{out} is not empty and has no manifest.json, so it is not a snapshot. '
                          'Refusing to replace it; choose another --out.')


def run(options: Options) -> dict:
    out = options.out.resolve()
    check_replaceable(out)
    schemas = sorted(options.schemas.glob('*.xsd'))
    if not schemas:
        raise ExportError(f'No ERML 3.0 schemas (*.xsd) found in {options.schemas}')

    staging = out.with_name(out.name + '.partial')
    if staging.exists():
        shutil.rmtree(staging)
    staging.mkdir(parents=True)
    try:
        layers = {layer.type_name: export_layer(options, staging, layer) for layer in LAYERS}
        schema_dir = staging / 'schemas' / 'erml-3.0'
        schema_dir.mkdir(parents=True)
        for xsd in schemas:
            shutil.copy2(xsd, schema_dir / xsd.name)
        manifest = {
            'title': 'ERML 3.0 Test Bed snapshot',
            'generated': datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace('+00:00', 'Z'),
            'generator': 'tools/export_static.py',
            'sample': options.sample,
            'partial': bool(options.max_features),
            'source': {'wfs': options.wfs, 'srsName': SRS_NAME},
            'layers': layers,
            'schema': 'schemas/erml-3.0/earthresourceml.xsd',
        }
        (staging / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
        check_replaceable(out)
        if out.exists():
            shutil.rmtree(out)
        staging.rename(out)
    except BaseException:
        shutil.rmtree(staging, ignore_errors=True)
        raise
    return manifest


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    parser.add_argument('--wfs', default='http://127.0.0.1:8088/geoserver/ows', help='GeoServer OWS endpoint')
    parser.add_argument('--out', type=Path, default=ROOT / 'ui' / 'public' / 'data', help='snapshot directory (replaced)')
    parser.add_argument('--schemas', type=Path, default=ROOT / 'geoserver_data' / 'www' / 'schemas' / 'erml-3.0')
    parser.add_argument('--page-size', type=int, default=500, help='features per request; 0 = one request per type')
    parser.add_argument('--max-features', type=int, default=0, help='stop after N features per type (partial export)')
    parser.add_argument('--timeout', type=float, default=600, help='seconds per request')
    parser.add_argument('--sample', action='store_true', help='mark the snapshot as sample data (UI shows a banner)')
    parser.add_argument('--quiet', action='store_true')
    args = parser.parse_args(argv)
    options = Options(wfs=args.wfs, out=args.out, schemas=args.schemas, page_size=args.page_size,
                      max_features=args.max_features, timeout=args.timeout, sample=args.sample, quiet=args.quiet)
    started = time.monotonic()
    try:
        manifest = run(options)
    except ExportError as error:
        print(f'error: {error}', file=sys.stderr)
        return 1
    counts = ', '.join(f'{name} {layer["count"]}' for name, layer in manifest['layers'].items())
    log(options, f'Wrote {options.out} in {time.monotonic() - started:.0f}s: {counts}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
