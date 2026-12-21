---
question: "Why does the same dataset differ between GBIF and OBIS, and how can the two versions be aligned?"
category: "Publishing"
tags: [ipt, gbif, eurobis, duplicates, harvesting, obis-network, republishing]
answerer:
  - "Pieter Provoost, OBIS Secretariat"
  - "Rubén Pérez Pérez, GBIF Spain and OBIS Data Coordination Group Co-Chair"
  - "Joana Beja, EurOBIS (VLIZ)"
  - "Cyril Radermecker, EurOBIS (VLIZ)"
sources: [004, 041, 057]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Why does a species record found in GBIF not appear in OBIS?"
  - "Why do the record counts and metadata of a dataset differ between OBIS and GBIF?"
  - "Should I add OBIS as a network on my IPT when the dataset already exists in OBIS through another IPT?"
  - "How do I make sure dataset records and metadata look the same on both platforms after re-ingestion?"
related:
  - "003-endorsement-of-new-gbif-publishers-through-obis"
pinned: false
changelog: []
---

When a dataset appears in both [GBIF](https://www.gbif.org) and OBIS but the record counts or the metadata differ, the usual cause is that OBIS ingested a copy of the dataset from a different [IPT](https://www.gbif.org/ipt) than the one GBIF uses, typically a regional IPT such as the [EurOBIS](https://www.eurobis.org) IPT. If the original provider has since improved or republished the dataset on its own IPT, the copy held elsewhere stays at the earlier version.

**Preferred solution: ingest from the source IPT.** OBIS has a strong preference for ingesting datasets straight from the IPT of the organisation that owns them, and for fixing any issue at the source instead of letting several instances of the same dataset diverge. If the organisation hosting the other copy agrees, OBIS replaces the older versions with the up-to-date ones from the source IPT.

**Removing the duplicate copy.** In the case discussed, EurOBIS agreed with this approach and removes its own copy once the dataset is in OBIS, so that only one version exists. This is part of a wider restructuring of the EurOBIS IPT, where only datasets that do not already exist on other IPT instances are published. The restructuring involves manual steps to avoid any loss of data quality, so it takes time, and tackling it in subsets makes it manageable.

**When the original owner starts publishing directly to GBIF.** If the organisation that owns a dataset begins to publish it directly to GBIF, OBIS can harvest the dataset straight from GBIF. The regional node then removes its older versions from its own IPT and updates its other data flows with the GBIF version. Before OBIS makes the switch, the node confirms which existing OBIS datasets the new dataset replaces, and the OBIS data manager checks that the metadata of the new dataset is complete, even if it is already live on GBIF.

**Always include the OBIS network.** For marine datasets, always include the OBIS network on the IPT as a default practice. When the dataset is assigned to the OBIS network, the OBIS network datasets tool can detect it, and the relevant regional node can endorse it after a quality control check, which is the standard data flow.

**If the OBIS record is simply out of sync.** A common cause of differences is a legacy issue: the regional IPT stopped republishing a dataset, but OBIS was not properly notified to redirect its metadata page to the resource on the original IPT (or it was notified but not updated). Outdated licences can have the same origin, for example an old non-commercial licence that was later changed but never synchronised along the regional data flow. These issues should not appear with new datasets, but they still occur with old ones. When the dataset is no longer available on the regional IPT, OBIS is the only portal that is out of sync, and a simple fix is to send OBIS a list with the original IPT resource URL of each dataset. The regional team works on such updates in bulk, but they can be done in batches when a specific data provider asks. Once OBIS has processed the update, the two portals are back in sync.

**Catalogues that federate metadata.** The [Ocean InfoHub](https://oceaninfohub.org), which is fed by the federated [ODIS](https://oceaninfohub.org/odis/) (Ocean Data and Information System) of [IODE](https://iode.org/), exposes metadata from several catalogues, including OBIS and [EMODnet](https://emodnet.ec.europa.eu/). Its records might not be synchronised with the catalogues they were harvested from, and users may find several records of the same dataset without knowing whether they are different versions. For matters concerning the EurOBIS IPT, you can contact the EurOBIS team at info@eurobis.org or bio@emodnet.eu.

**When network tagging does not trigger a notification.** If the metadata of the copy held on another IPT links to the older version, the OBIS automation may conclude that the data are already in OBIS and send no notification. In that situation, tagging the dataset with the OBIS network may not work, so send an email to the OBIS helpdesk (helpdesk@obis.org) instead.
