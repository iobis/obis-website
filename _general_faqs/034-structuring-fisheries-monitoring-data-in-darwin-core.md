---
question: "How should complex fisheries monitoring data be structured in Darwin Core for OBIS?"
category: "Publishing"
tags: [darwin-core, fisheries, events, parent-event-id, humboldt-extension, nodes, structuring]
answerer:
  - "Steve Formel, OBIS Secretariat"
sources: [060]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "How can I represent species-level subevents within a single fishing operation?"
  - "Should I use eMoF or parentEventID for morphometric measurements of subsampled individuals?"
  - "Where can I find an OBIS expert with experience in fisheries data?"
related: []
pinned: false
changelog: []
---

Fisheries monitoring data is complex, and there is no settled publishing model for this data type yet. The information below reflects the situation in May 2025.

**What Darwin Core offers today.** There are mechanisms for the hierarchical structuring of data in [Darwin Core](https://manual.obis.org/darwin_core.html), based on [`eventID`](https://dwc.tdwg.org/terms/#dwc:eventID) and [`parentEventID`](https://dwc.tdwg.org/terms/#dwc:parentEventID), which are described in the [OBIS manual](https://manual.obis.org/identifiers.html#eventid). Depending on your needs, they might not be sufficient.

**Ongoing work by other groups.** Arriving at a publishing model for this data type is of interest to many groups, including [NOAA](https://www.noaa.gov/), [FISHGLOB](https://fishglob.sites.ucsc.edu/) and [GOOS](https://goosocean.org/). FISHGLOB has a vision to use the [Humboldt extension](https://eco.tdwg.org/) to Darwin Core, but this is still in the preliminary stages of exploration. NOAA is working internally to standardise its data across its fisheries science centres and is not yet ready to share these data as Darwin Core.

**Getting support.** OBIS nodes can help with publishing data from their region, and the OBIS team can put you in touch with a suitable node, for example one that has helped publish data from the same country. The OBIS Secretariat can assist on an ad hoc basis, but cannot offer dedicated time. You can write to helpdesk@obis.org with further questions.
