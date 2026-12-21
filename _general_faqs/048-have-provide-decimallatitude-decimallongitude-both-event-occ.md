---
question: "Do I have to provide decimalLatitude and decimalLongitude for both the Event and the Occurrence tables?"
category: "Data formatting"
tags: [decimallatitude, decimallongitude, event-core, occurrence-core, coordinates]
answerer:
  - "OBIS Manual contributors"
sources: [manual-faq]
manual_commit: cd40408
manual_questions:
  - "Do I have to provide decimalLatitude and decimalLongitude for the Event and Occurrence tables?"
manual_hashes:
  - "34624d608a8e"
date_added: 2026-11-05
date_updated: 2026-11-05
related: []
pinned: false
changelog: []
---

The answer may depend on the structure of your dataset, but generally, no. If you have an [Event core](https://manual.obis.org/format_event.html), you do not need to repeat the location information in the Occurrence table, although you can if you wish. If you are using an [Occurrence core](https://manual.obis.org/format_occurrence.html), the location information must be provided in the Occurrence table.
