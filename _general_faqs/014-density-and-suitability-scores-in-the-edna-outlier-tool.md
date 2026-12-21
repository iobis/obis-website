---
question: "What do the density and suitability scores mean in the OBIS eDNA outlier detection tool?"
category: "Data quality"
tags: [edna, outlier-detection, density, suitability, quality-control, annotations, introduced-species]
answerer:
  - "Pieter Provoost, OBIS Secretariat"
sources: [025]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Above which density value should I reject an annotation?"
  - "What should the alternative column contain in the outlier detection tool?"
  - "How should I use the annotation and comment columns of the tool?"
  - "Can a low score indicate an introduced species?"
related:
  - "013-submit-corrected-dataset-as-new-version"
pinned: false
changelog: []
---

The geographic outlier detection tool at [ednaqc.obis.org](https://ednaqc.obis.org) gives each record two scores. Neither should be used as a hard filter.

**Density.** The density score refers to the density distribution of [GBIF](https://www.gbif.org) and OBIS records at the location of the observation. Locations at the core of the species distribution score 1, and locations completely outside the distribution score 0. There is no discrete cutoff value to use, and filtering solely on these scores is not advised. The scores depend on existing occurrence data, which will always be biased and incomplete, so they are best used to quickly identify potential issues that need to be investigated further.

**Suitability.** Suitability is similar, but it is based on the known temperature preference of the species instead of geography. A detection may be well outside the known distribution but in a location with a suitable temperature. A low density score combined with a high suitability score may indicate a detection of an introduced species. A very low suitability score is an additional red flag.

**Annotation, alternatives and comments.** These columns and the annotation buttons were added for internal use, while checking eDNA data. Corrected identifications are entered in the alternative column, the annotations are downloaded, and a script is used to fix the dataset. The OBIS team intends to make this functionality more useful for other users in future versions, by exporting annotations in a standardised format and providing a script or R package for data cleaning.
