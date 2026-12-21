---
question: "How do I report an error in a record in OBIS, and how is it corrected?"
category: "Data quality"
tags: [data-quality, error-report, coordinates, orphaned-datasets, publishing-pipeline, correction]
answerer:
  - "Steve Formel, OBIS Secretariat"
sources: [068]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "A record in OBIS appears on land although the species lives in the deep sea. Who can fix it?"
  - "The coordinates in OBIS differ from those on the website of the collection. What should I do?"
  - "What is an orphaned dataset in OBIS?"
related: []
pinned: false
changelog: []
---

If you find an error in an OBIS record, send it to the helpdesk (helpdesk@obis.org) with the link to the record or taxon page in OBIS, and, if you can, the link to the original record, for example a catalogue number or the landing page of the collection. This lets the OBIS team verify the problem quickly.

**How the report is handled.**

1. The OBIS team verifies the error by comparing the OBIS record with the original source. In the case discussed, the longitude was shifted by one decimal place in OBIS, which placed a deep-sea species on land, while the original record had the correct value.
2. The team identifies where the error was introduced. A mismatch of this kind suggests that the value was corrupted when the data were aligned to the [Darwin Core](https://manual.obis.org/darwin_core.html) standard.
3. The team contacts the dataset contact or the curators of the collection. If the publishing process can be updated at the source, the data can be corrected.

**Orphaned datasets.** Sometimes OBIS holds a copy of a dataset that is curated by another organisation, after the publisher stopped maintaining the publishing endpoint. Such a dataset is orphaned, and it can be difficult to correct because there is no active publisher. In that case, the OBIS team looks for the dataset contact or for people involved in the curation of the data, and asks them to help update the publishing pipeline, or to point to someone who can.

**What you can do.** If you know who curates the original data, you can contact them too. Corrections have to come through the publishing process of the data owner.
