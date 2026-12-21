---
question: "How do I obtain a taxon checklist for an area?"
category: "Access and download"
tags: [checklist, robis, r, geometry, eez, species-list]
answerer:
  - "OBIS Manual contributors"
sources: [manual-faq]
manual_commit: cd40408
manual_questions:
  - "How do I obtain a taxon checklist for an area?"
manual_hashes:
  - "b6634c563985"
date_added: 2026-11-05
date_updated: 2026-11-05
related:
  - "019-robis-failed-to-connect-to-the-obis-api"
pinned: false
changelog: []
---

There are a few possible ways to obtain a taxon checklist for a given area. The example below obtains a checklist of the species in an exclusive economic zone (EEZ). It creates a bounding box around the area of interest, fetches the occurrences within the box, and then filters them with the exact geometry.

```r
library(mregions)
library(dplyr)
library(robis)
library(sf)

# Obtain the EEZ as an sf object
geom <- mr_shp(key = "MarineRegions:eez", filter = "Albanian Exclusive Economic Zone", maxFeatures = NULL)

# Get the WKT of the bounding box
wkt <- st_as_text(st_as_sfc(st_bbox(geom)), digits = 6)

# Fetch the occurrences for the bounding box
occ <- occurrence(geometry = wkt) %>%
  st_as_sf(coords = c("decimalLongitude", "decimalLatitude"), crs = 4326)

# Filter using the exact geometry
occ_filtered <- occ %>%
  filter(st_intersects(geometry, geom, sparse = FALSE)) %>%
  as_tibble() %>%
  select(-geometry)

# Get the taxa
alb_taxa <- occ_filtered %>%
  group_by(phylum, class, order, family, genus, species, scientificName) %>%
  summarize(records = n())
```
