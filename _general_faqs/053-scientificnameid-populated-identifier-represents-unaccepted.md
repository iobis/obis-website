---
question: "Can scientificNameID be populated with an identifier that represents an unaccepted taxon name?"
category: "Taxonomy"
tags: [taxonomy, worms, scientificnameid, lsid, unaccepted-names]
answerer:
  - "OBIS Manual contributors"
sources: [manual-faq]
manual_commit: cd40408
manual_questions:
  - "Can scientificNameID be populated with an identifier (e.g. WoRMS LSID) representing an unaccepted taxon name?"
manual_hashes:
  - "0b0fc91310bd"
date_added: 2026-11-05
date_updated: 2026-11-05
related: []
pinned: false
changelog: []
---

Yes. The identifier in [`scientificNameID`](https://dwc.tdwg.org/terms/#dwc:scientificNameID) should always correspond to the name that is in the `scientificName` field, even if that name is unaccepted in [WoRMS](https://www.marinespecies.org).

For example, if the species name "Holothuria mammiculata" was provided, but this name is unaccepted in WoRMS and the accepted name is "Holothuria (Stauropora) pervicax Selenka, 1867", `scientificNameID` should correspond to the original name, with the LSID `urn:lsid:marinespecies.org:taxname:529968`. The identifier must correlate with the name as recorded in `scientificName`.
