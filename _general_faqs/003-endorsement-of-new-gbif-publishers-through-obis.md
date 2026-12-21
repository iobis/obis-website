---
question: "How does OBIS endorse a new organisation that wants to publish data to GBIF and OBIS?"
category: "Publishing"
tags: [endorsement, gbif, publisher, obis-network, ipt, nodes]
answerer:
  - "Ward Appeltans, OBIS Secretariat"
  - "Leen Vandepitte, EurOBIS (VLIZ)"
  - "Cyril Radermecker, EurOBIS (VLIZ)"
  - "Rubén Pérez Pérez, GBIF Spain and OBIS Data Coordination Group Co-Chair"
sources: [006, 007, 008, 009, 010, 017]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "What does it mean when GBIF says a new organisation requires endorsement by OBIS?"
  - "How do I get my organisation endorsed by OBIS as a GBIF data publisher?"
  - "How do I make my datasets appear in the OBIS network on GBIF?"
  - "I submitted the become a publisher form and have not received a response. What should I do?"
  - "Can an organisation without its own IPT publish data to OBIS?"
  - "Can marine monitoring data with only high-level taxonomy be published to OBIS?"
related:
  - "002-dataset-differs-between-gbif-and-obis"
pinned: false
changelog: []
---

When an organisation registers as a [GBIF](https://www.gbif.org) data publisher and applies for endorsement through OBIS, GBIF sends an endorsement request to OBIS. The OBIS Secretariat reviews it as the OBIS representative in the context of GBIF. GBIF asks for a response as soon as possible and within a maximum of 30 days. Until the endorsement is confirmed, the organisation remains hidden on GBIF.org. Once endorsed, it becomes publicly visible and searchable.

**What OBIS looks for.** OBIS endorses an organisation under the OBIS network umbrella when the organisation agrees to publish its marine data to both GBIF and OBIS. When the organisation is connected to an OBIS node or a regional data centre, the OBIS team checks with that node before endorsing, and confirms to the organisation once the endorsement is done.

**If your request seems stuck.** If you submitted the GBIF "become a publisher" form and have not received a response, the publisher record may be pending endorsement by OBIS. A data manager of an OBIS node can look up the publisher record in the [GBIF registry](https://registry.gbif.org/) to check its status, and ask the OBIS helpdesk (helpdesk@obis.org) to endorse it.

**Publishing through a node IPT.** Organisations that do not run their own [IPT](https://www.gbif.org/ipt) can publish through the IPT of an OBIS node. Once the organisation is endorsed as part of the OBIS network, datasets for which it is indicated as the publishing organisation on the node IPT are also linked to the OBIS network on the GBIF portal. Where an organisation does run its own IPT, OBIS can include that IPT instance under a node and harvest the data directly.

**Flagging datasets for OBIS.** When you publish a dataset, indicate OBIS as a network in the dataset metadata on the IPT. OBIS then receives a notification and can start reviewing the data and harvesting it into OBIS. On a node IPT, this is done by adding OBIS as a network on the IPT resource, after which the dataset should flow to OBIS.

**Datasets with limited taxonomic detail.** Some datasets, such as habitat or benthos monitoring, contain only very high-level taxon ranks (in the worst case just "Biota"). OBIS has example datasets of this kind, where the measurements are recorded in the (extended) [MeasurementOrFact](https://manual.obis.org/formatting.html) extension of [Darwin Core](https://manual.obis.org/darwin_core.html).

**Getting help.** The OBIS team can help you structure your dataset if you write to helpdesk@obis.org. The [OBIS manual](https://manual.obis.org) also captures a lot of how-to information.
