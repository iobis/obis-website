---
question: "Why are abundance and biomass columns empty in my OBIS download, and how can I get them?"
category: "Access and download"
tags: [download, abundance, biomass, extended-measurement-or-fact, mapper, occurrence, presence-only]
answerer:
  - "Rubén Pérez Pérez, GBIF Spain and OBIS Data Coordination Group Co-Chair"
sources: [016]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Why are individualCount, organismQuantity and organismQuantityType empty in the occurrence download?"
  - "How do I download measurement data together with occurrence records from the OBIS mapper?"
  - "Can I download quantitative data for a large area?"
related: []
pinned: false
changelog: []
---

If the columns [`individualCount`](https://dwc.tdwg.org/terms/#dwc:individualCount), [`organismQuantity`](https://dwc.tdwg.org/terms/#dwc:organismQuantity) and [`organismQuantityType`](https://dwc.tdwg.org/terms/#dwc:organismQuantityType) are empty in an OBIS occurrence download, there are two common explanations.

**The quantities are in the measurement extension.** Many data providers do not store quantifications in the occurrence fields. They use the more interoperable [Extended MeasurementOrFact](https://manual.obis.org/format_emof.html) (eMoF) extension instead. When you download from the [OBIS mapper](https://mapper.obis.org), make sure you also download the Extended (Measurement Or Fact) data. The [OBIS manual](https://manual.obis.org/access.html#mapper) has a tutorial on how to include all the available data in the download.

**The datasets may be presence-only.** Some datasets are presence-only or presence-absence datasets. They do not contain abundance or biomass information, so those columns stay empty for their records.

**Getting help.** The OBIS helpdesk (helpdesk@obis.org) reaches the OBIS Secretariat. For questions about European data, the [EurOBIS](https://www.eurobis.org) data managers can also be contacted, and it is useful to attach files that support your question.
