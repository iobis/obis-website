---
question: "Can I have multiple eMoF tables, one for Event and one for Occurrence measurements?"
category: "Data formatting"
tags: [emof, extensions, event-core, occurrence-core, ipt]
answerer:
  - "OBIS Manual contributors"
sources: [manual-faq]
manual_commit: cd40408
manual_questions:
  - "Can I have multiple eMoF tables, one for Event and one for Occurrence measurements?"
manual_hashes:
  - "cf3a94ccaa70"
date_added: 2026-11-05
date_updated: 2026-11-05
related: []
pinned: false
changelog: []
---

Yes. You can create multiple [eMoF](https://manual.obis.org/format_emof.html) tables if it is simpler for you to separate event and occurrence measurement data. However, you must make sure that all tables include the correct identifiers: [`eventID`](https://dwc.tdwg.org/terms/#dwc:eventID) for measurements related to events, and both [`occurrenceID`](https://dwc.tdwg.org/terms/#dwc:occurrenceID) and `eventID` for measurements associated with occurrences.

When you add multiple tables of the same type in the [IPT](https://www.gbif.org/ipt), they are treated as if they were a single table, so there is no issue if you would like to do this.
