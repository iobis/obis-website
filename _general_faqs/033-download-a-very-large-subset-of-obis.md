---
question: "What is the best way to download a very large subset of OBIS data?"
category: "Access and download"
tags: [download, large-downloads, robis, mapper, aws, open-data, api]
answerer:
  - "Pieter Provoost, OBIS Secretariat"
sources: [058]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Why does my robis download fail again and again at a large file size?"
  - "Why do I get \"Failed to connect to the OBIS API\" in the middle of a big download?"
  - "Is the mapper or the R package better for large downloads?"
related:
  - "019-robis-failed-to-connect-to-the-obis-api"
  - "022-download-the-full-obis-dataset-for-free"
  - "010-robis-error-when-pulling-large-datasets"
pinned: false
changelog: []
---

**The R package is not suited to large downloads.** The `robis` package is slow for large downloads, and brief interruptions of the API make the download fail, usually part of the way through.

**The mapper is a better option.** A download requested through the [OBIS mapper](https://mapper.obis.org) is prepared on the server, so it is not affected by short interruptions. It can still take some time to run.

**For very large subsets, use the full dataset.** If you analyse a very large subset, for example all shallow-water records worldwide, it is highly recommended to download the full OBIS dataset from AWS instead. The options are listed on the [OBIS data access page](https://obis.org/data/access/), and the AWS dataset is documented in the [obis-open-data repository](https://github.com/iobis/obis-open-data). You can then filter the data locally.
