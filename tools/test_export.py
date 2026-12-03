#!/usr/bin/env python3
"""Tests for tools/export_static.py against the mock WFS (tools/mock_wfs.py + tools/fixtures).

    python3 tools/test_export.py
"""
from __future__ import annotations

import json
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from export_static import NS, ROOT, ExportError, Options, run  # noqa: E402
from mock_wfs import MockWFS  # noqa: E402

SCHEMAS = ROOT / 'geoserver_data' / 'www' / 'schemas' / 'erml-3.0'


def features_by_id(path: Path) -> dict[str, dict]:
    return {f['properties']['id']: f for f in json.loads(path.read_text())['features']}


class ExportTest(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = Path(tempfile.mkdtemp())
        self.out = self.tmp / 'data'

    def export(self, server: MockWFS, **kw) -> dict:
        return run(Options(wfs=server.url, out=self.out, schemas=SCHEMAS, quiet=True, **kw))

    def test_snapshot_from_paged_wfs(self) -> None:
        with MockWFS().start() as server:
            manifest = self.export(server, page_size=2)
        # paged: 6 occurrences in pages of 2 (plus the hits request)
        mo_pages = [r for r in server.requests if r['typenames'] == 'er:MineralOccurrence' and 'startindex' in r]
        self.assertEqual([r['startindex'] for r in mo_pages], ['0', '2', '4'])
        self.assertTrue(all(r['srsname'] == 'EPSG:4283' for r in server.requests))

        self.assertEqual({k: v['count'] for k, v in manifest['layers'].items()},
                         {'er:MineralOccurrence': 6, 'er:Mine': 2, 'er:MiningActivity': 1})
        self.assertEqual(json.loads((self.out / 'manifest.json').read_text()), manifest)
        self.assertFalse(manifest['sample'])

        occurrences = features_by_id(self.out / 'mineral-occurrences.geojson')
        alpha = occurrences['mineraloccurrence.9000002']
        self.assertEqual(alpha['geometry']['coordinates'], [121.7036, -31.2571])
        self.assertEqual(alpha['properties'], {
            'id': 'mineraloccurrence.9000002',
            'identifier': 'http://example.org/erml3-test/id/mineraloccurrence/9000002',
            'name': 'Alpha Deposit', 'type': 'deposit', 'commodity': 'gold',
            'parent': 'http://example.org/erml3-test/id/mineraloccurrence/9000001',
        })
        self.assertEqual(occurrences['mineraloccurrence.9000004']['properties']['commodity'], 'nickel')
        self.assertEqual(occurrences['mineraloccurrence.9000006']['properties']['commodity'], 'iron-ore')
        self.assertNotIn('parent', occurrences['mineraloccurrence.9000001']['properties'])

        mines = features_by_id(self.out / 'mines.geojson')
        self.assertEqual(mines['mine.9100001']['properties']['status'], 'operating')  # newest status first
        self.assertEqual(mines['mine.9100001']['properties']['names'], ['Lefroy Alpha Pit'])
        self.assertEqual(mines['mine.9100002']['properties']['status'], 'historic')
        activities = features_by_id(self.out / 'mining-activities.geojson')
        self.assertEqual(activities['miningactivity.9200001']['properties']['type'], 'open-pit')

        self.assertTrue((self.out / 'schemas' / 'erml-3.0' / 'earthresourceml.xsd').is_file())
        self.assertFalse((self.out.parent / 'data.partial').exists())

    def test_feature_documents_are_standalone_erml(self) -> None:
        with MockWFS().start() as server:
            self.export(server, page_size=4)
        path = self.out / 'gml' / 'MineralOccurrence' / 'mineraloccurrence.9000002.xml'
        source = path.read_text(encoding='utf-8')
        # GeoServer's prefixes survive, so the file reads like the WFS response
        self.assertIn('<er:MineralOccurrence gml:id="mineraloccurrence.9000002">', source)
        self.assertIn('xmlns:gsmlb="http://www.opengis.net/gsml/4.1/GeoSciML-Basic"', source)
        self.assertNotIn('localhost', source)

        root = ET.fromstring(source.encode())
        self.assertEqual(root.tag, f'{{{NS["wfs"]}}}FeatureCollection')
        self.assertEqual((root.get('numberMatched'), root.get('numberReturned')), ('1', '1'))
        members = root.findall('wfs:member/er:MineralOccurrence', NS)
        self.assertEqual(len(members), 1)
        self.assertEqual(len(members[0].findall('er:oreEstimate/er:OreMeasureObservation/er:oreAmount', NS)), 4)
        locations = root.get(f'{{{NS["xsi"]}}}schemaLocation').split()
        schema = dict(zip(locations[0::2], locations[1::2]))
        self.assertEqual(schema[NS['er']], '../../schemas/erml-3.0/earthresourceml.xsd')
        self.assertEqual(schema[NS['wfs']], 'http://schemas.opengis.net/wfs/2.0/wfs.xsd')
        self.assertTrue((path.parent / schema[NS['er']]).resolve().is_file())

        mine = self.out / 'gml' / 'Mine' / 'mine.9100001.xml'
        self.assertIn('<er:MiningActivity gml:id="miningactivity.9200001">', mine.read_text(encoding='utf-8'))
        self.assertFalse((self.out / 'gml' / 'MiningActivity').exists())

    def test_single_request_per_type(self) -> None:
        with MockWFS().start() as server:
            manifest = self.export(server, page_size=0)
        self.assertEqual(manifest['layers']['er:MineralOccurrence']['count'], 6)
        self.assertFalse(any('startindex' in r for r in server.requests))

    def test_partial_export(self) -> None:
        with MockWFS().start() as server:
            manifest = self.export(server, page_size=4, max_features=3, sample=True)
        self.assertEqual(manifest['layers']['er:MineralOccurrence']['count'], 3)
        self.assertTrue(manifest['partial'])
        self.assertTrue(manifest['sample'])

    def test_detects_server_that_ignores_paging(self) -> None:
        with MockWFS(ignore_paging=True).start() as server:
            with self.assertRaisesRegex(ExportError, 'not paging'):
                self.export(server, page_size=2)
        self.assertFalse(self.out.exists())

    def test_replaces_previous_snapshot_only(self) -> None:
        with MockWFS().start() as server:
            self.export(server)
            stale = self.out / 'gml' / 'Mine' / 'mine.stale.xml'
            stale.write_text('stale')
            self.export(server)
            self.assertFalse(stale.exists())

            other = self.tmp / 'not-a-snapshot'
            other.mkdir()
            (other / 'keep.txt').write_text('keep')
            with self.assertRaisesRegex(ExportError, 'not a snapshot'):
                run(Options(wfs=server.url, out=other, schemas=SCHEMAS, quiet=True))
            self.assertTrue((other / 'keep.txt').exists())


if __name__ == '__main__':
    unittest.main(verbosity=2)
