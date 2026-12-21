---
question: "Why is a Darwin Core term, such as verbatimIdentification, missing in OBIS although it is mapped in my IPT?"
category: "Publishing"
tags: [ipt, darwin-core, extensions, verbatimidentification, mapping, troubleshooting, republishing]
answerer:
  - "Pieter Provoost, OBIS Secretariat"
sources: [064]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Why does the IPT show an error about an outdated version of the Occurrence extension?"
  - "How do I update the Darwin Core types and extensions in the IPT?"
  - "Why are some of my mapped terms not shown on the OBIS occurrence page?"
related: []
pinned: false
changelog: []
---

If a term that is mapped in your [IPT](https://www.gbif.org/ipt) does not show up in OBIS, the cause can be an outdated version of an extension installed in the IPT, even if the IPT software itself is up to date. In the case discussed, the IPT was using a version of the Occurrence extension dating back to 2015, and the IPT gave an error message about it.

**How to fix it.**

1. In the IPT, go to Administration > Darwin Core Types and Extensions, and update the outdated extension (here, the Occurrence extension).
2. Check and fix the mapping of your resource.
3. Republish the dataset.

After the next harvest, the term appears in OBIS. You can check an occurrence record on the OBIS website to confirm.

**Be aware of removed terms.** You can also update the other core and extension versions in the IPT, but be aware that some terms may be removed in newer versions, so review your mappings afterwards.
