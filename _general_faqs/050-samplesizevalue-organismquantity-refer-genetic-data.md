---
question: "What do sampleSizeValue and organismQuantity refer to for genetic data?"
category: "Data formatting"
tags: [dna, edna, samplesizevalue, organismquantity, qpcr]
answerer:
  - "OBIS Manual contributors"
sources: [manual-faq]
manual_commit: cd40408
manual_questions:
  - "What does sampleSize and organismQuantity refer to for genetic data?"
manual_hashes:
  - "e0f5f65798c5"
date_added: 2026-11-05
date_updated: 2026-11-05
related:
  - "040-understanding-data-fields-and-dates-in-obis-downloads"
pinned: false
changelog: []
---

For genetic data, [`sampleSizeValue`](https://dwc.tdwg.org/terms/#dwc:sampleSizeValue) and [`organismQuantity`](https://dwc.tdwg.org/terms/#dwc:organismQuantity) do **not** refer to the amount sampled or to the number of organisms. Instead, these fields are related to either 1) the number of sequence reads for eDNA data, or 2) the number of droplets or partitions for qPCR data.

See the [DNA data guidelines](https://manual.obis.org/dna_data.html) in the [OBIS manual](https://manual.obis.org) for more details.
