---
question: "Should I use taxon-specific P01 codes for measurementTypeID?"
category: "Data formatting"
tags: [vocabulary, bodc, p01, measurement-type-id, emof]
answerer:
  - "OBIS Manual contributors"
sources: [manual-faq]
manual_commit: cd40408
manual_questions:
  - "Should I use taxon-specific P01 codes to populate for measurementTypeID? e.g. http://vocab.nerc.ac.uk/collection/P01/current/A15985A1"
manual_hashes:
  - "109ca818ddf6"
date_added: 2026-11-05
date_updated: 2026-11-05
also_asked:
  - "Can I use a P01 code such as A15985A1 in measurementTypeID?"
related: []
pinned: false
changelog: []
---

No. You should never use taxon-specific P01 codes, for example [http://vocab.nerc.ac.uk/collection/P01/current/A15985A1](http://vocab.nerc.ac.uk/collection/P01/current/A15985A1). The taxa are already identified in the Occurrence table, in the fields `scientificName` and [`scientificNameID`](https://dwc.tdwg.org/terms/#dwc:scientificNameID).
