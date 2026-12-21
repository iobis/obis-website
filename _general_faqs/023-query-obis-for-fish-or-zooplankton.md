---
question: "How can I query OBIS for all taxa of a group such as fish or zooplankton that is not a single taxonomic group?"
category: "Access and download"
tags: [worms, taxonomy, api, fish, zooplankton, functional-groups, eov, query]
answerer:
  - "Steve Formel, OBIS Secretariat"
  - "Ben Boydens, WoRMS (VLIZ)"
  - "Bart Vanhoorne, WoRMS Data Management Team (VLIZ)"
  - "Laura Brenskelle, NOAA US IOOS"
  - "OBIS Manual contributors"
sources: [040, manual-faq]
manual_commit: cd40408
manual_questions:
  - "How do I filter by or obtain trait information for OBIS data (e.g. all benthic organisms)?"
manual_hashes:
  - "6068f386d2a0"
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Can the WoRMS API filter taxa on an attribute value?"
  - "How do I get a list of all fish taxa from WoRMS?"
  - "What counts as zooplankton when I pull data from OBIS?"
  - "Can I run the same taxon query across OBIS and GBIF?"
  - "How do I filter OBIS data by trait, for example all benthic organisms?"
related: []
pinned: false
changelog: []
---

Both OBIS and [GBIF](https://www.gbif.org) can be queried with the same list of taxa, and WoRMS is the natural place to build that list for marine groups. Groups such as fish or zooplankton are not straightforward to retrieve, for the reasons below.

**OBIS itself cannot filter by trait.** It is currently not possible to filter OBIS data by trait. To obtain trait information, use the traits database of WoRMS, where, for example, searching by "functional group" lets you specify benthos, plankton, nekton and other groups. The [WoRMS attributes search](https://www.marinespecies.org/traits/aphia.php?p=attributes) is the entry point.

**The API limitation.** The [WoRMS API](https://www.marinespecies.org/rest/) currently cannot filter on attribute values (the WoRMS team is working on this). Two workarounds are available:

- List all taxa that have a functional group or attribute, and filter the result locally. This works, but the number of results and API calls is likely to be large. The WoRMS team can run the query for you if you contact them.
- Retrieve all children of the relevant higher taxa with the `AphiaChildrenByAphiaID` method, which gives a result equivalent to selecting the group by its attribute. For fish, the higher taxa are Agnatha ([AphiaID](https://www.marinespecies.org/aphia.php?p=search) 1829), Chondrichthyes (AphiaID 1517375) and Osteichthyes (AphiaID 152352).

**Fish.** WoRMS annotates a handful of groups as paraphyletic, and fish are one of them (around 24,000 species). You can browse them through the [WoRMS attributes search](https://www.marinespecies.org/traits/aphia.php?p=attributes). Note that the paraphyletic attribute also covers other groups, such as algae, so the list needs filtering. A list of higher-level WoRMS taxa used to select fish is available in the [eov_taxonomy folder](https://github.com/ioos/marine_life_data_network/tree/main/eov_taxonomy) of the IOOS marine life data network repository.

**Zooplankton.** Zooplankton is not a taxonomic group. It consists of animals with a planktonic lifestyle, which includes taxa that are planktonic for their whole life and others that are planktonic only in a larval stage. A checklist is therefore hard to define, because it depends on the life stage interacting with the scientific name.

**Agree on a definition.** For work that compares data across space and time, the community needs to agree on what is meant by "fish" (for example, whether cartilaginous fishes, lampreys and hagfishes are included) and by "zooplankton", and to document the definition that was used.
