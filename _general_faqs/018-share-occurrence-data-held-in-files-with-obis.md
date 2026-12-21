---
question: "How can an organisation that holds occurrence data in files, and prefers to send updates once a year, share it through OBIS?"
category: "Publishing"
tags: [publishing, ipt, darwin-core, aquamaps, nodes, fisheries, bycatch]
answerer:
  - "Steve Formel, OBIS Secretariat"
  - "Ward Appeltans, OBIS Secretariat"
sources: [032, 054]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "How does AquaMaps relate to OBIS data?"
  - "Can we send our dataset by email once a year instead of providing a web service?"
  - "What data specifications, metadata and formats does OBIS require?"
  - "Can an organisation become an OBIS node or publish through an existing node?"
related:
  - "016-publishing-without-a-data-hosting-infrastructure"
pinned: false
changelog: []
---

**OBIS and AquaMaps.** [AquaMaps](https://www.aquamaps.org) draws in part on OBIS data, together with several other sources. AquaMaps interprets the data into distribution models, whereas OBIS data are the occurrences themselves. By sharing occurrence data through OBIS, an organisation creates a body of data that the whole world can reuse directly, for purposes and models that make sense for other communities.

**Where to learn more.** The [OBIS manual](https://manual.obis.org/) is the best resource to learn about OBIS, including data specifications, metadata and formats.

**What a data provision consists of.** OBIS uses the [Darwin Core](https://manual.obis.org/darwin_core.html) standard, which is in essence a controlled vocabulary for the column headers of spreadsheets. The unit for sharing Darwin Core data is a [Darwin Core Archive](https://manual.obis.org/data_format.html), a zip file that is easy to share by email. The archive also contains an [Ecological Metadata Language (EML)](https://manual.obis.org/eml.html) file that describes the dataset as a whole. You can think of Darwin Core as describing the ingredients, and EML as the recipe. Darwin Core is flexible and relatively simple, there are many resources for learning how to work with it, and the OBIS team is happy to help communities learn.

**Sending files versus using an IPT.** An annual update of a dataset sent by email is acceptable. However, it is recommended to investigate publishing the data through an [IPT](https://www.gbif.org/ipt), a web application operated by many OBIS nodes. The IPT is a ready-made tool for creating and publishing those files, and it is designed to help non-technical users create Darwin Core Archives. This approach gives your team the agency to curate the data as your community sees fit, and it opens the possibility of directly sharing your data with other communities beyond OBIS. The OBIS team is happy to find the solution that works best for you.

**Working with a node.** An organisation can also consider becoming an OBIS node, or publish through an existing national, regional or thematic node that can host the data on its IPT. If the organisation holds original data it collected itself, or acts as an aggregator of data from others, either route can be discussed with the OBIS team.
