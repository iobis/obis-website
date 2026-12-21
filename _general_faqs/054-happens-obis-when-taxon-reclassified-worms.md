---
question: "What happens in OBIS when a taxon is reclassified in WoRMS?"
category: "Taxonomy"
tags: [taxonomy, worms, reclassification, originalscientificname, accepted-names]
answerer:
  - "OBIS Manual contributors"
sources: [manual-faq]
manual_commit: cd40408
manual_questions:
  - "What happens when a WoRMS taxonomy is changed? e.g. a species is reclassified"
manual_hashes:
  - "0b038ad8dbda"
date_added: 2026-11-05
date_updated: 2026-11-05
also_asked:
  - "Do I have to trace species names that changed in WoRMS?"
related:
  - "015-accepted-name-listed-as-no-accepted-name"
pinned: false
changelog: []
---

When a species is reclassified in [WoRMS](https://www.marinespecies.org), the original `scientificName` and [`scientificNameID`](https://dwc.tdwg.org/terms/#dwc:scientificNameID) provided in a dataset remain unchanged. WoRMS lists the old identifier as "unaccepted" and links to the accepted taxon entry, and this is reflected in the taxonomic information attached to a dataset download.

**An example.** If you search for Manta birostris in OBIS ([taxon 105857](https://obis.org/taxon/105857)), the status of the taxon in WoRMS is unaccepted. At the bottom of the page, it links to the currently accepted name ([taxon 1026118](https://obis.org/taxon/1026118)). You can find an occurrence that shows the **source** `scientificName` as "Manta" while the **interpreted** `scientificName` is "Mobula" ([example occurrence](https://obis.org/occurrence/00032775-252c-44b3-9c95-be1c9adb2fe4)). The `originalScientificName` field is populated with the source name in the interpreted output.

**What this means for users.** You do not have to trace species names yourself. However, if the [Darwin Core Archive](https://manual.obis.org/data_format.html) is downloaded from the dataset page instead of being obtained through R or the mapper, all fields contain the original values. It remains good practice to also check the identifiers against WoRMS to see whether any have been updated when you download data.
