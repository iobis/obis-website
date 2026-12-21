---
question: "Why can I not register my dataset with GBIF from the IPT, and how do I fix the licence error?"
category: "Publishing"
tags: [ipt, gbif, licence, registration, publishing, troubleshooting]
answerer:
  - "Christian Elloran, ASEAN Centre for Biodiversity (SEAOBIS)"
sources: [047]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "What does \"the current published version was not assigned one of the licences that GBIF supports\" mean?"
  - "How does a data provider get an account on a node IPT?"
related:
  - "008-assign-obis-network-when-publishing-to-gbif"
pinned: false
changelog: []
---

If the [IPT](https://www.gbif.org/ipt) refuses to register a dataset with [GBIF](https://www.gbif.org) and shows the message "The resource cannot be registered because the current published version was not assigned one of the licences that GBIF supports", the licence of the published version is not recognised as one of the GBIF-supported options, even if it looks equivalent to a supported one.

**How to fix it.** In the IPT, set the licence of the dataset by choosing one of the GBIF-supported licences from the licence dropdown menu, publish the resource again, and then register it with GBIF. In the case discussed, this resolved the problem, and the dataset was then registered and visible on GBIF.

**Publishing through a node IPT.** Data providers who do not run their own IPT can ask an OBIS node to create an account on the node IPT. The account has publisher access, so the provider can manage and publish datasets and edit the dataset metadata. Datasets published through a node IPT may also appear automatically on the dashboard of that node, if it has one.
