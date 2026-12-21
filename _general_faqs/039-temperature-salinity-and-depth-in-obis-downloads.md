---
question: "Does OBIS data include environmental variables such as temperature, salinity and depth?"
category: "Access and download"
tags: [environmental-data, temperature, salinity, depth, download, mapper, robis, raster]
answerer:
  - "Silas Principe, OBIS Secretariat"
sources: [069]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "How do I pair occurrence coordinates with environmental data?"
  - "Can I download records for a genus with environmental information without using R?"
  - "How do I get additional environmental variables for OBIS records?"
related:
  - "009-abundance-and-biomass-missing-in-download"
pinned: false
changelog: []
---

**Included in every download.** All occurrence records from OBIS come with temperature, salinity and depth information. You can get these by downloading data from the [OBIS mapper](https://mapper.obis.org/), which does not require any programming. Queries made with the R package (`robis`) also return this information.

**Genus-level records.** You can search by genus instead of by species to get all records at genus level.

**Additional environmental variables.** If you need more environmental information than what is included, use the coordinates of the records (the columns [`decimalLongitude`](https://dwc.tdwg.org/terms/#dwc:decimalLongitude) and [`decimalLatitude`](https://dwc.tdwg.org/terms/#dwc:decimalLatitude)) to extract the values from a raster layer.
