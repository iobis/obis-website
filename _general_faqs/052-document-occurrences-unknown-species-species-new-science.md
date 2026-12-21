---
question: "How do I document occurrences of unknown species, species new to science or species with temporary names?"
category: "Taxonomy"
tags: [taxonomy, unknown-species, identificationqualifier, open-nomenclature, new-species]
answerer:
  - "OBIS Manual contributors"
sources: [manual-faq]
manual_commit: cd40408
manual_questions:
  - "How do I document occurrences from unknown species, those new to science, or those with temporary names? e.g. Eurythenes sp. DISCOLL.PAP.JC165.674"
manual_hashes:
  - "37483589884c"
date_added: 2026-11-05
date_updated: 2026-11-05
also_asked:
  - "How do I record a name such as Eurythenes sp. DISCOLL.PAP.JC165.674?"
related: []
pinned: false
changelog: []
---

Occurrences of unknown species, or of species new to science, should be documented according to the recommendations of [Horton et al. 2021](https://www.frontiersin.org/articles/10.3389/fmars.2021.620702/full).

Populate the `scientificName` field with the genus, and provide the open nomenclature sign "sp." in `identificationQualifier`. You must also indicate why species-level identification is unavailable. To do this, supplement "sp." with either "stet." (stetit) or "indet." (indeterminabilis). If neither of these applies, for example for undescribed new species, add a unique taxon identifier code after "sp." in `identificationQualifier`, as in Eurythenes sp. DISCOLL.PAP.JC165.674.

**Avoid simple codes.** Do not use simple alphanumeric codes such as "Eurythenes sp. 1" or "Eurythenes sp. A". As for [`eventID`](https://dwc.tdwg.org/terms/#dwc:eventID) and [`occurrenceID`](https://dwc.tdwg.org/terms/#dwc:occurrenceID), strive to provide a more complex and globally unique identifier. You can build it by combining higher taxonomic information with information related to a collection, institution, museum or collection code, sample number or museum accession number, expedition, dive number, or timestamp. This ensures that name strings remain unique within large repositories such as OBIS. It is also recommended to include these temporary names on the labels of physical specimens.
