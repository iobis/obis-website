---
question: "Why does the robis package fail when I pull large datasets with extensions, and what can I do?"
category: "Access and download"
tags: [robis, r, api, extensions, dna-derived-data, parquet, open-data, download]
answerer:
  - "Pieter Provoost, OBIS Secretariat"
sources: [018]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Why do I get the error \"The OBIS API was not able to process your request\" in robis?"
  - "How can I download complete OBIS datasets including extension records?"
  - "Is there a way to get OBIS data in bulk without using the API?"
related: []
pinned: false
changelog: []
---

When `robis` returns the error "The OBIS API was not able to process your request" for certain datasets that include extensions, the likely cause is the default chunk size. By default, `robis` pulls 5000 occurrences at a time. For datasets with a relatively high number of extension records per occurrence record (for example [DNA Derived Data](https://manual.obis.org/dna_data.html) together with the [Extended MeasurementOrFact](https://manual.obis.org/format_emof.html) extension), this can cause a memory issue on the server.

**Reduce the chunk size.** The chunk size can be reduced temporarily by setting the following option before running your query:

```r
options(robis_page_size = 1000)
```

**Download from the open data bucket.** Alternatively, you can pull the entire OBIS dataset, or individual datasets, from AWS as [Parquet](https://parquet.apache.org) files. This is documented on the [OBIS data access page](https://obis.org/data/access/) and in the [obis-open-data repository](https://github.com/iobis/obis-open-data). Individual datasets are available at addresses of the form `https://obis-open-data.s3.amazonaws.com/occurrence/<dataset-id>.parquet`.
