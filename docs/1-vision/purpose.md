# Purpose

| | |
|---|---|
| **status** | current |
| **updated** | 2026-12-03 |

> Show EarthResourceML 3.0 working end to end on real data: a relational source, a standards
> publisher, a schema-valid document per feature, and a UI that reads nothing but the standard.

---

## Why a test bed

A data standard is easy to read and hard to judge. ERML 3.0 is a release candidate; the useful
questions about it are practical ones:

- Can existing ERML 2.0 holdings be remapped without loss?
- Which 3.0 classes and properties can a real agency populate, and which stay empty?
- Does the model support the views people want: a project and its deposits, a resource statement by
  JORC category, a mine's status history and production?
- What does a client need to do to consume it?

The test bed answers these with working software instead of diagrams. Each answer is visible in the
UI and inspectable in the GML behind it.

## Audience

| Audience | What they get |
|----------|---------------|
| CGI ERML working group | Evidence about the 3.0 model on a national dataset; gaps worth fixing before release |
| Data providers (geological surveys) | A worked example of App-Schema mappings from a simple relational model |
| Client developers | A small, readable consumer of ERML 3.0 GML (`ui/src/app/erml-gml.ts`) |
| Decision makers | A map they can click to see what the standard carries |

## What "in practice" means here

1. **Real source data.** Every mineral occurrence, mine and mining activity in the GA EarthResource
   WFS, with reserves and resources from GA's `ama:ReservesAndResources`.
2. **A real publisher.** GeoServer App-Schema, the same software surveys run in production.
3. **Real documents.** The site serves GeoServer's GML unchanged apart from packaging (see
   [static-snapshot.md](../2-specification/static-snapshot.md)).
4. **A real consumer.** The UI parses that GML by namespace and local name. If a property is not in
   the document, the UI cannot show it.

## Non-goals

- Authoritative data. GA records are copied, remapped and mixed with synthetic content; use the GA
  service for anything that matters.
- A production portal. There is no authentication, editing or live service on the public site.
- A general ERML client. The parser covers what the mappings publish.

---

See [principles.md](principles.md) for the rules the project follows.
