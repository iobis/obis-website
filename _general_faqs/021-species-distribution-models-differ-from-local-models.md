---
question: "Why can the OBIS species distribution model maps differ from a local, higher-resolution model?"
category: "Data quality"
tags: [species-distribution-models, sdm, resolution, mpa-europe, data-gaps, suitability]
answerer:
  - "Silas Principe, OBIS Secretariat"
sources: [037]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Why does the model predict high suitability in areas where the species does not occur?"
  - "Why are there few occurrence points on the map for my species?"
  - "How can I contribute missing local data so that the models improve?"
related: []
pinned: false
changelog: []
---

When a [species distribution model](https://doi.org/10.1146/annurev.ecolsys.110308.120159) (SDM) shown by OBIS looks less precise than a regional model for the same species, several factors usually explain the difference.

**Occurrence data used.** The models were built with data available in OBIS and [GBIF](https://www.gbif.org) from 1950 to 2024, the period covered when the data were prepared for modelling. Some clean-up was applied, which may have removed records in some regions. Because only these two global databases were used, important datasets from local institutions that have not been published to OBIS or GBIF may be missing.

**Resolution.** The OBIS models work at a resolution of 5 km, which is coarse but adequate for a large-scale study. A regional model can use a much finer resolution, for example 20 m, and can use environmental layers developed specifically for that region (such as rocky substrate), which are not available at the larger scale.

**Study area.** The models are always fitted with the whole extent of the species, whereas a regional model may be fitted only to the extent of a single national waters area. This can also lead to differences.

**Thresholds.** When the threshold is applied to the ensemble model to remove areas of low suitability, areas that look like over-predictions in the unthresholded map may disappear.

**Help improve the models.** Missing local datasets can be brought to OBIS. If you know of a dataset that is not yet published, the OBIS team can contact the authors and invite them to submit it, which ensures the data reach a larger community. Write to helpdesk@obis.org.
