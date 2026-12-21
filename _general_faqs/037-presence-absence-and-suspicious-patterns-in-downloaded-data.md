---
question: "How can I tell presence from absence records in downloaded data, and what explains suspicious spatial patterns?"
category: "Data quality"
tags: [presence, absence, occurrencestatus, darwin-core, spatial-patterns, coordinates, metadata, download]
answerer:
  - "Katherine Tattersall, OBIS Australia (CSIRO)"
  - "Steve Formel, OBIS Secretariat"
sources: [066]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Does a download contain only presence records?"
  - "Can I treat all downloaded records of a species as presence?"
  - "Why do the records in my download line up along lines or in a grid?"
related:
  - "020-presence-and-absence-records-in-the-obis-mapper"
pinned: false
changelog: []
---

**Presence and absence.** A dataset can contain both presence and absence information. The two are told apart with the [Darwin Core](https://manual.obis.org/darwin_core.html) field [`occurrenceStatus`](https://dwc.tdwg.org/terms/#dwc:occurrenceStatus), which has the value "present" or "absent". Do not assume that every downloaded record is a presence record, and check this field before you treat records as presence only. How occurrences are recorded in Darwin Core is described in the [OBIS manual](https://manual.obis.org/darwin_core.html#occurrence).

**Suspicious spatial patterns.** A download usually combines many datasets from many publishers, so there is no single explanation for unexpected patterns. Often they are caused by:

- adherence to a geographic feature or a transect;
- the even deployment of gear such as longlines or traps;
- generalised spatial coordinates, which some datasets use to protect sensitive species or to align records to a grid.

**What to do.** Explore the [EML](https://manual.obis.org/eml.html) metadata of the datasets in your download, and contact the data providers with questions about patterns that look suspicious.
