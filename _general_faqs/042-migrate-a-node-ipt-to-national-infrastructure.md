---
question: "How can an OBIS node move its datasets from an IPT hosted by another organisation to its own IPT infrastructure?"
category: "Publishing"
tags: [nodes, ipt, migration, hosting, doi, publisher, gbif, eurobis]
answerer:
  - "Bart Vanhoorne, EurOBIS (VLIZ)"
  - "Joana Beja, EurOBIS (VLIZ)"
  - "Ward Appeltans, OBIS Secretariat"
sources: [020]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "How do I ask for an IPT hosted at another organisation to be removed or redirected?"
  - "How do I update the publishing institutions of datasets after migrating an IPT?"
  - "What happens to datasets from my country that are published on another node IPT?"
related:
  - "016-publishing-without-a-data-hosting-infrastructure"
  - "012-recent-published-date-on-an-unchanged-dataset"
pinned: false
changelog: []
---

Some OBIS nodes start with their datasets hosted on an [IPT](https://www.gbif.org/ipt) run by another organisation, for example a regional data centre, and later decide to host them on national infrastructure. The migration was handled as follows in a case where a node moved to its own IPT.

**Steps taken by the node.**

1. Install a new IPT for the node on the national infrastructure, and migrate all datasets to it.
2. Keep the existing DOIs and UUIDs of the datasets, so that they continue to be published through [GBIF](https://www.gbif.org) without breaking identifiers.
3. Update the publishing institution in the metadata for the datasets where the correct institution is known. For datasets where it is not yet certain, keep the generic node publisher until the information is available. A generic node publisher does not give visibility to the institutions that actually produced the data.
4. Provide the GBIF helpdesk with the list of dataset UUIDs and their publishers, because the publisher records of datasets registered in GBIF can only be changed by GBIF staff when the node has no association with them in the registry.

**Asking the previous host to retire the old IPT.** Once the migration is complete, ask the hosting organisation to remove the old IPT, or to redirect its address to the new one. The host removes it after receiving confirmation from GBIF, and the removal is confirmed to the node. Keep the regional team's shared mailbox (for example info@eurobis.org for [EurOBIS](https://www.eurobis.org)) in copy, so that all colleagues are informed.

**Datasets that are published elsewhere.** Datasets that are already published through other IPTs, or are in the process of being published, remain where they are. The node can ask for their addresses so that it can repatriate them to the national system. Datasets that originate in the country but were submitted to a regional programme, such as through [EMODnet Biology](https://emodnet.ec.europa.eu/en/biology) or a project, and are published on a regional IPT, cannot simply be deleted. The existing data flows from provider to regional programme and the updates that depend on them must be considered, and each case needs to be assessed individually.

**Publishing in future.** For data collected in the country by researchers of national institutions, the node can ask to be suggested as the primary publication point, so that the datasets are published through the national node IPT and can then be consumed from there.
