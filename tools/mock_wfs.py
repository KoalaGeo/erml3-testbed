#!/usr/bin/env python3
"""A tiny stand-in for GeoServer's WFS 2.0 GetFeature, serving tools/fixtures/<Type>.xml.

Supports what tools/export_static.py uses: typeNames, resultType=hits, count and startIndex.
Used by tools/test_export.py, and to rebuild the sample snapshot without GeoServer:

    python3 tools/mock_wfs.py --port 8089 &
    python3 tools/export_static.py --wfs http://127.0.0.1:8089/geoserver/ows --sample
"""
from __future__ import annotations

import argparse
import io
import re
import threading
import xml.etree.ElementTree as ET
from copy import copy
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qsl, urlparse

FIXTURES = Path(__file__).resolve().parent / 'fixtures'
WFS = 'http://www.opengis.net/wfs/2.0'


def load_fixture(type_name: str) -> tuple[ET.Element, list[ET.Element]]:
    path = FIXTURES / f'{type_name.split(":")[-1]}.xml'
    events = ET.iterparse(path, events=('start-ns',))
    for _, (prefix, uri) in events:
        if prefix and not re.fullmatch(r'ns\d+', prefix):
            ET.register_namespace(prefix, uri)
    root = events.root  # type: ignore[attr-defined]
    return root, root.findall(f'{{{WFS}}}member')


class MockWFS(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, port: int = 0, ignore_paging: bool = False):
        super().__init__(('127.0.0.1', port), Handler)
        self.ignore_paging = ignore_paging
        self.requests: list[dict[str, str]] = []

    @property
    def url(self) -> str:
        return f'http://127.0.0.1:{self.server_address[1]}/geoserver/ows'

    def start(self) -> 'MockWFS':
        threading.Thread(target=self.serve_forever, daemon=True).start()
        return self

    def __exit__(self, *exc) -> None:
        self.shutdown()
        self.server_close()


class Handler(BaseHTTPRequestHandler):
    server: MockWFS

    def do_GET(self) -> None:  # noqa: N802 (http.server API)
        params = {k.lower(): v for k, v in parse_qsl(urlparse(self.path).query)}
        self.server.requests.append(params)
        if params.get('request', '').lower() != 'getfeature':
            return self.reply(400, b'only GetFeature is mocked')
        try:
            root, members = load_fixture(params.get('typenames', ''))
        except FileNotFoundError:
            return self.reply(400, b'unknown typeNames')
        if params.get('resulttype') == 'hits':
            chosen = []
        else:
            start = 0 if self.server.ignore_paging else int(params.get('startindex', 0))
            count = int(params['count']) if 'count' in params else len(members)
            chosen = members[start:start + count]
        response = copy(root)  # shallow: same attributes, no children
        response[:] = chosen
        response.set('numberMatched', str(len(members)))
        response.set('numberReturned', str(len(chosen)))
        buffer = io.BytesIO()
        ET.ElementTree(response).write(buffer, encoding='UTF-8', xml_declaration=True)
        self.reply(200, buffer.getvalue(), 'application/gml+xml; version=3.2')

    def reply(self, status: int, body: bytes, content_type: str = 'text/plain') -> None:
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args) -> None:  # keep test output quiet
        pass


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Serve tools/fixtures as a WFS 2.0 GetFeature endpoint.')
    parser.add_argument('--port', type=int, default=8089)
    server = MockWFS(parser.parse_args().port)
    print(f'Mock WFS on {server.url}')
    server.serve_forever()
