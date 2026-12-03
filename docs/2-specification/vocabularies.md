# Vocabularies

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> Every coded value in the dataset is a vocabulary URI. `ui/public/data/vocabularies.json` carries
> the labels, definitions, hierarchy and ICS ages and colours of every concept in the schemes the data
> uses, built from pinned upstream sources by `tools/build_vocabularies.py`.

---

## Sources

| Source | URIs | Pinned at | Licence |
|--------|------|-----------|---------|
| CGI and EarthResourceML vocabularies (SKOS RDF/XML) | `http://resource.geosciml.org/classifier/cgi/<scheme>/<slug>` | GeoscienceAustralia/geosciml.org `a023e01` | CC BY 4.0 |
| International Chronostratigraphic Chart (SKOS Turtle, VocPub profile) | `http://resource.geosciml.org/classifier/ics/ischart/<Unit>` | i-c-stratigraphy/chart `6c565a0` | CC BY 4.0 |
| Test bed vocabularies | `http://example.org/erml3-test/vocab/<scheme>/<slug>` | `tools/synthetic-vocabularies.json` | CC0 1.0 |

The CGI files come from the repository behind `resource.geosciml.org`; the ICS chart from the
Commission's own repository, whose URIs are mapped to the CGI ones (ICS concepts keep a
`skos:exactMatch` to `https://data.stratigraphy.org/data/gts/<Unit>`).

## What is used

| | |
|---|---|
| Schemes | 34 (28 CGI/ERML, the ICS chart, 5 test bed) |
| Concepts | 1316 (178 ICS units) |
| Terms used by the data | 313 |
| ICS label languages | en, de, es, fr, it, ja, ko, nl, pl, pt-br, ru, zh |

Test bed schemes exist only where ERML 3.0 has a property and no community vocabulary:

| Scheme | Used by |
|--------|---------|
| commodity-importance | `er:commodityImportance` |
| mineral-deposit-type (hierarchical: magmatic, hydrothermal, sedimentary, surficial) | `er:MineralDepositModel/er:mineralDepositType` |
| mineral-system-association | `er:associationType` |
| waste-type | `er:wasteType` |
| product | `er:Product/er:product` |

The UI tags their terms `synthetic` and draws their chips with a dashed border.

## File format

One JSON object, one source, scheme or concept per line so diffs stay readable.

```json
{
  "description": "...",
  "sources": [{ "id": "ics", "title": "...", "publisher": "...", "url": "...", "retrieved": "...", "licence": "CC BY 4.0" }],
  "schemes": { "<scheme URI>": { "title": "...", "source": "ics", "concepts": 178 } },
  "concepts": {
    "http://resource.geosciml.org/classifier/ics/ischart/Neoarchean": {
      "label": "Neoarchean", "scheme": "...", "definition": "...", "broader": ["...Archean"],
      "exactMatch": "https://data.stratigraphy.org/data/gts/Neoarchean",
      "rank": "Era", "begin": 2800, "end": 2500, "color": "#F99BC1", "order": 172,
      "labels": { "en": "Neoarchean", "de": "Neoarchaikum", "ja": "新太古界／代 （新始生界／代）" }
    }
  }
}
```

| Member | Meaning |
|--------|---------|
| `label` | `skos:prefLabel` (English); the data's `title` must equal it |
| `broader` | `skos:broader` within the scheme; the UI's filters include narrower concepts |
| `begin`, `end`, `beginError`, `endError` | ICS boundary ages in Ma |
| `rank`, `color`, `order` | ICS rank, official chart colour, chart order |
| `labels` | ICS labels by language (prefLabel, else altLabel) |

## Rebuilding

```bash
python3 tools/build_vocabularies.py --cache .vocab-cache    # writes ui/public/data/vocabularies.json
python3 tools/build_vocabularies.py --check                 # CI: fails if the file is stale
```

To use a new CGI scheme, add its file name to `ERML_FILES` or `CGI_FILES`; to move to a newer
upstream, change `GA_COMMIT` or `ICS_COMMIT`. Then run `node tools/check-data.mjs`: labels that
changed upstream show up as title mismatches.
