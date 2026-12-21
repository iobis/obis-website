---
question: "Why are some of my datasets missing from my organisation's OBIS institute page, and how can I fix it?"
category: "Data management"
tags: [institute-page, organizations, metadata, ipt, contacts, affiliation, reference-table]
answerer:
  - "Mathew Biddle, NOAA US IOOS"
  - "Pieter Provoost, OBIS Secretariat"
sources: [012, 045]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "How do I add datasets to an OBIS institute page?"
  - "Why was a newly published dataset not linked to my institute page automatically?"
  - "Can the OBIS team remove an old or duplicate dataset from OBIS?"
related:
  - "003-endorsement-of-new-gbif-publishers-through-obis"
pinned: false
changelog: []
---

Datasets are linked to institute pages automatically, based on the contacts in the dataset metadata. Institutes are linked by checking the following fields of the [EML](https://manual.obis.org/eml.html) contacts against a reference table: organisation name, city, country and URL. If one of the contacts of a dataset matches an institute in the table, for example when its organisation is given as the institute name or as the abbreviated joint name that the institute uses, the dataset is linked to the institute page without any manual step.

**Why a dataset may not be linked.** There are two common causes.

- **Inconsistent organisation names.** In the case discussed, the datasets that mapped correctly used the same affiliation as the institute record (an abbreviated joint name), while the datasets that did not map used the full spelled-out name of the organisation in the associated party metadata of the [IPT](https://www.gbif.org/ipt).
- **A missing entry in the reference table.** The institute names can be in the table without being combined with a given country code, or the table may never have been used to link entries with a given city. In both cases the link does not work even though the metadata looks right.

**How to fix it.** First make the organisation name consistent across all datasets, using the name that appears on the institute page, in the contacts of each IPT resource, and check that the city, country and URL are filled in. Once the metadata is updated in the IPT, the change is reflected in OBIS after the next harvest. If the metadata is correct and the dataset is still missing from the institute page, report it to the helpdesk (helpdesk@obis.org) with the links to the dataset and to the institute page. The OBIS data manager can add the missing entry to the reference table, after which the dataset is listed on the institute page. The web application that used to help node managers link datasets manually no longer works, so reporting to the helpdesk is the way to proceed.

**If you cannot edit a dataset.** If you do not have editing privileges for a dataset in the IPT, ask the IPT administrator, for example the node or organisation that hosts the IPT, to update the contacts for you.

**Removing an old or duplicate dataset.** To have an outdated or duplicate dataset removed from OBIS, send its OBIS dataset link to the helpdesk. The OBIS data manager removes it on request.
