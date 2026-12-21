---
question: "Can I use the OBIS diversity indicators, such as richness and the Shannon-Wiener index, in my analysis?"
category: "Data quality"
tags: [diversity, indicators, richness, shannon-wiener, es50, sampling-effort, bias, occupancy-models]
answerer:
  - "Pieter Provoost, OBIS Secretariat"
sources: [056]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Is the sampling effort in OBIS sufficient to calculate ES50 at a 1 degree resolution?"
  - "Can I get an evenness or Shannon-Wiener layer for the OBIS diversity indicators?"
  - "How should I estimate species richness from OBIS data?"
related: []
pinned: false
changelog: []
---

The OBIS diversity indicators need to be used very carefully. Two issues stand out.

**Sampling effort is biased at any spatial scale.** Coverage differs strongly between regions, including between coastal zones, so a difference between two cells can reflect a difference in sampling effort and not in diversity.

**The number of records is used as a proxy for abundance.** The records come from many different types of surveys, and this assumption does not hold across them. Some datasets, such as those from satellite tracking, include a large number of records for a single species. Others, such as eDNA datasets, include a wide variety of species, and the relative abundance of those species is not necessarily reflected in the number of records.

**More robust alternatives.** For analyses that need reliable richness or evenness estimates, a more robust approach is either to work with data collected using standardised sampling protocols, although the coverage is then likely to be very limited, or to produce [occupancy models](https://www.mbr-pwrc.usgs.gov/software/presence.html) for a well-studied group and collate these to estimate richness. The OBIS team is working on the latter, but no product is available on short notice.

**Availability of indicator layers.** The indicator layers are available as [GeoPackage](https://www.geopackage.org) files, which include a [Shannon-Wiener index](https://training.galaxyproject.org/training-material/topics/ecology/tutorials/obisindicators/tutorial.html) layer, and the team can share them on request through helpdesk@obis.org.
