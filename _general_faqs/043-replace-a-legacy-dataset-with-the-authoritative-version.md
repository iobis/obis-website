---
question: "How can a legacy dataset in OBIS be corrected or replaced by the authoritative version held by the data owner?"
category: "Data quality"
tags: [correction, legacy-datasets, nodes, ipt, private, replacement, authoritative-data]
answerer:
  - "Ward Appeltans, OBIS Secretariat"
  - "Maria Cornthwaite, OBIS Canada"
sources: [021]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Records in OBIS come from a raw version of our data that was never meant for public distribution. What can we do?"
  - "Can the OBIS node remove a dataset while the owner prepares a corrected one?"
  - "Who can take down an old dataset that was published through a node IPT?"
related:
  - "030-remove-a-dataset-with-errors-and-keep-it-in-the-ipt"
pinned: false
changelog: []
---

Sometimes a dataset in OBIS was published long ago from a raw or preliminary version of the data, while the data owner now maintains a verified, authoritative database. If you find yourself in that situation, contact the OBIS node that published the dataset, or the OBIS helpdesk (helpdesk@obis.org), who will put you in touch with the node manager.

**What the node manager can do.** The node manager can take down the dataset from the node [IPT](https://www.gbif.org/ipt) and discuss with the data owner how it can be replaced by data from the authoritative database. Two options are available while the new version is being prepared:

- **Make the dataset private.** It is then visible only to the people with access to the IPT, such as the data owner and the node manager, and it is removed from OBIS.
- **Delete the dataset** from the node IPT entirely, and make sure that it is removed from OBIS.

In both cases the node manager makes sure that the old version disappears from OBIS while the data owner works on the new version.

**Legacy datasets often need renovation.** Datasets published many years ago may have shortcomings, such as missing occurrence identifiers, fields that are mapped incorrectly or a missing [`basisOfRecord`](https://dwc.tdwg.org/terms/#dwc:basisOfRecord). These are further reasons to replace them instead of patching them.

**Replacing only a subset.** If only part of the dataset is affected, for example the records of one taxonomic group, the data owner can offer the verified data for that subset as the replacement and agree with the node on the timing, so that the old records are not removed before the new ones are ready. Isolating the affected records by a taxon code or similar field helps to identify what has to be removed.
