---
question: "Can OBIS ingest datasets that are published through an RSS feed instead of an IPT?"
category: "Publishing"
tags: [rss, ipt, harvesting, endpoints, duplicates, gbif, collections]
answerer:
  - "Pieter Provoost, OBIS Secretariat"
sources: [043]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Are datasets published to GBIF through an RSS feed automatically ingested by OBIS?"
  - "Why is the same dataset listed twice in OBIS with different identifiers?"
  - "What happens when a data provider changes its publishing endpoint?"
related:
  - "002-dataset-differs-between-gbif-and-obis"
pinned: false
changelog: []
---

Yes. An [RSS feed](https://www.rssboard.org/rss-specification) that exposes the datasets of a provider can be registered in the OBIS system, and datasets can be ingested from it, in the same way as from an [IPT](https://www.gbif.org/ipt) endpoint. This is useful for collection management systems that can export [Darwin Core](https://manual.obis.org/darwin_core.html) Archives with extensions, without using an IPT.

**Duplicate listings after a change of endpoint.** When a provider changes its publishing mechanism, the older endpoint may still be registered, and the same dataset can then appear twice in OBIS, with identifiers that do not match the [GBIF](https://www.gbif.org) or internal dataset identifiers. Contact the helpdesk (helpdesk@obis.org) in that case. The OBIS team can remove the versions from the older endpoint and point them to the current ones.
