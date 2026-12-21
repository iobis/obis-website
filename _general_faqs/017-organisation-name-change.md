---
question: "How are changes to a dataset's organisation or institution name handled in OBIS (for example after a rebrand)?"
category: "Data management"
tags: [metadata, organizations, ocean-expert, gbif, ipt, rebrand]
answerer:
  - "Steve Formel, OBIS Secretariat"
sources: [031]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Can OBIS re-read or re-crawl the metadata for an existing dataset?"
  - "How do I create or update an organisation ID in OBIS?"
  - "What happens in OBIS and GBIF when an institution is renamed or rebranded?"
related: []
pinned: false
changelog: []
---

When the organisation or institution behind a dataset changes its name, the change can usually be handled by updating the existing metadata rather than creating new records. The same underlying organisation is preserved, so consistency is maintained as long as the identifiers stay the same. It is generally not a big deal: the metadata needs to be updated, and both networks (OBIS and [GBIF](https://www.gbif.org)) need to be aware of the change.

**Re-reading dataset metadata.** Once a dataset has been harvested for the first time, it is added to the [OBIS registry](https://metadata.obis.org/) and crawled regularly, so metadata updates are picked up automatically. You can confirm a recent harvest by checking the "Published" timestamp on the dataset's OBIS landing page. GBIF works the same way.

**Updating the organisation record.** Organisations in OBIS are managed through [OceanExpert](https://oceanexpert.org). Rather than creating a new organisation identifier for the renamed institution, it is usually simplest to update the existing OceanExpert record, unless there is a reason to maintain both entities separately. GBIF manages organisations separately as publishers in its own registry, and the GBIF helpdesk can help update the corresponding publisher record. If the identifier stays the same and only the metadata is updated, most linkages should continue to work.

**Points to manage during a rename.**

- **IPT domain.** If the domain of the [IPT](https://www.gbif.org/ipt) changes, OBIS needs to update its harvesting whitelist, and GBIF needs to update its registry.
- **Records across both networks.** Update the organisation in OceanExpert (OBIS) and the publisher record in the [GBIF registry](https://registry.gbif.org/), and make sure the GBIF helpdesk is informed.
- **Node page metadata.** The metadata of the relevant [OBIS node page](https://obis.org/about/nodes/) needs to be updated. Send the new information to the helpdesk when it is ready.

If it is important to keep a visible trail of the former name in the metadata, that is trickier, and it is worth raising with the helpdesk directly.
