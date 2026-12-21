---
question: "Why do records of the same taxon have different taxonRank values, and how do I select species-level records?"
category: "Data quality"
tags: [taxonrank, worms, aphiaid, genus, species, r, open-data, taxonomy]
answerer:
  - "Pieter Provoost, OBIS Secretariat"
sources: [074]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Why are there taxonRank values such as Especie, GENUS, Genus and NA for the same AphiaID?"
  - "Is taxonRank taken from WoRMS?"
  - "How do I get all records of a genus, including the species-level records?"
related:
  - "022-download-the-full-obis-dataset-for-free"
pinned: false
changelog: []
---

**Where taxonRank comes from.** The `taxonRank` field contains the value provided by the data publisher, so it is not based on [WoRMS](https://www.marinespecies.org). As a result, the same taxon can have different spellings of the rank, or an empty value, depending on the dataset. The OBIS team plans to look into changing this.

**Selecting records by taxon.** Filtering on `aphiaid` returns only the records that are identified exactly at that taxon. For a genus, that means only the genus-level records. To get all records of the genus, including those identified to species level, filter on the genus identifier instead, for example `genusid`. To keep only species-level records (or below), filter on `speciesid` not being empty.

**Deriving a rank column.** If you prefer to add a rank column based on the taxonomy columns of the records, you can do it in R as follows:

```r
mutate(taxonRank = case_when(
    !is.na(species) ~ "species",
    !is.na(genus) ~ "genus",
    !is.na(family) ~ "family",
    !is.na(order) ~ "order",
    !is.na(class) ~ "class",
    !is.na(phylum) ~ "phylum",
    TRUE ~ NA_character_
))
```

**Use the open data dataset.** The full OBIS dataset is available on the [AWS Open Data portal](https://registry.opendata.aws/obis/) and is always up to date, which makes it a better choice than a local snapshot. Its schema differs slightly from the snapshots, so use `interpreted.genus` instead of `genus` in queries. See the [obis-open-data repository](https://github.com/iobis/obis-open-data) for an example query in R. You need the [AWS CLI](https://aws.amazon.com/cli/) to download the dataset.
