---
question: "Can I get or publish other types of information in OBIS besides occurrences, such as bio-eco variables, DNA data or abiotic measurements?"
category: "Access and download"
tags: [measurements, emof, dna-derived-data, download, mapper, robis]
answerer:
  - "OBIS Manual contributors"
sources: [manual-faq]
manual_commit: cd40408
manual_questions:
  - "Can I get (or publish) other types of information from OBIS, besides occurences (e.g. bio-eco variables, DNA data, abiotic measurements, etc.)?"
manual_hashes:
  - "8300da4e08ff"
date_added: 2026-11-05
date_updated: 2026-11-05
also_asked:
  - "How do I download measurement or DNA data from OBIS?"
related:
  - "006-environmental-measurements-and-near-real-time-data"
  - "009-abundance-and-biomass-missing-in-download"
pinned: false
changelog: []
---

Yes. OBIS allows access to taxon occurrences and also to all kinds of measurement data, including DNA data. See the [Contribute](https://manual.obis.org/contribute.html) chapter of the manual for a list of the data accepted by OBIS. These data are recorded in the (Extended) [MeasurementOrFact](https://manual.obis.org/formatting.html) and [DNA Derived Data extension](https://manual.obis.org/dna_data.html) tables respectively.

**Downloading these data.**

- **On the OBIS website,** select MoF or DNA from the Dataset Type dropdown menu on the [advanced dataset search page](https://obis.org/datasets).
- **In the OBIS mapper,** check the box for MeasurementOrFact and/or DNADerivedData in the Extensions section.
- **In the R package robis,** use the `mof = TRUE` and/or `dna = TRUE` arguments.

More data filter options will be added in the future.
