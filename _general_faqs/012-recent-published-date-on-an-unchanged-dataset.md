---
question: "Why does an old dataset show a recent published date in OBIS, and can an outdated record be removed?"
category: "Data management"
tags: [published-date, eurobis, ipt, republishing, dataset-versions, deprecation]
answerer:
  - "Rubén Pérez Pérez, GBIF Spain and OBIS Data Coordination Group Co-Chair"
sources: [022]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Why was my dataset republished when nobody changed it?"
  - "Can the published date of a dataset be changed?"
  - "How can I move a dataset hosted by a regional IPT to my own IPT?"
  - "Can an old dataset be deleted, archived or hidden once a new version replaces it?"
related:
  - "002-dataset-differs-between-gbif-and-obis"
pinned: false
changelog: []
---

**Why the date is recent.** The "last published" date of a dataset is populated automatically by the [IPT](https://www.gbif.org/ipt) after every publication of the resource. It does not necessarily mean that the data were changed. The EurOBIS IPT, for example, is deleted and republished every 3 months for a number of reasons, so datasets hosted there show a recent published date even when their content has not changed for many years. The last harvested date is not visible in the IPT, but it can be seen in the [EurOBIS dataset list](https://www.eurobis.org/dataset_list). Because the field is filled in by the IPT system, it is probably not possible to change it.

**Avoiding this behaviour.** A dataset can be migrated to an IPT instance dedicated to the data provider, for example an institutional IPT instance hosted by a regional data centre. The provider can then manage and update the dataset without relying on the regional team, and the dataset is no longer republished on the regional schedule.

**Replacing an outdated record.** If an old record is superseded by a new submission, the old one can be deleted (or archived, deprecated or hidden). This can be done once the new version of the data has been ingested.
