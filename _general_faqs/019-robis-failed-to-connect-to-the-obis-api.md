---
question: "Why does robis return \"Failed to connect to the OBIS API\", and how can I fix it?"
category: "Access and download"
tags: [robis, r, api, polygon, wkt, troubleshooting, occurrence]
answerer:
  - "Silas Principe, OBIS Secretariat"
  - "OBIS Manual contributors"
sources: [035, manual-faq]
manual_commit: cd40408
manual_questions:
  - "How do I get data from multiple regions from OBIS?"
manual_hashes:
  - "3b776f942547"
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Why did my robis script stop working after I updated R?"
  - "How long can a polygon be when I query OBIS with robis?"
  - "Do I need a loop to query several species with robis?"
  - "How do I get data from multiple regions from OBIS?"
  - "Why do I get the error The OBIS API was not able to process your request with a complex polygon?"
related:
  - "010-robis-error-when-pulling-large-datasets"
pinned: false
changelog: []
---

If `robis` returns "Failed to connect to the OBIS API" while the [OBIS API](https://api.obis.org) itself is working normally, check the following.

**1. The polygon may be too complex.** If your query uses a polygon, count the characters of its [WKT](https://en.wikipedia.org/wiki/Well-known_text_representation_of_geometry) string with the R function `nchar()`. If there are more than 1500 characters, there is a great chance that the call will fail. Simplify the polygon in that case.

**2. Reinstall robis.** If the polygon is not the problem, uninstall the package with `utils::remove.packages("robis")` and install it again.

**3. Avoid looping over species.** You do not need a loop to query several species. Pass a vector of names to the function instead:

```r
library(robis)

species <- c("Acanthurus chirurgus", "Lytechinus variegatus")
polygon <- "POLYGON ((-56.689453 3.951941, -44.648437 -11.178402, -55.195313 -28.921631, -42.539062 -31.952162, -32.431641 -16.467695, -28.037109 -2.196727, -51.328125 9.622414, -56.689453 3.951941))"

nchar(polygon)  # check that the polygon is not too complex

occs <- occurrence(scientificname = species, geometry = polygon)
```

Species without records in the area simply do not appear in the result, so if you need a count for every species, join the counts back to your species list and the species without records will show as missing values.

**Querying complex areas or several regions.** If the areas that OBIS offers do not fit your use case, first define the boundaries of the regions you need. You can then query OBIS with a WKT polygon by passing a WKT string to the `geometry` parameter of the `robis::occurrence` function. There are limitations on polygon complexity, though, and if the polygon is too complex you are likely to receive the error "The OBIS API was not able to process your request".

For more complex spatial queries, index the OBIS and [GBIF](https://www.gbif.org) data against polygons and use finely gridded versions of these datasets, which makes the process faster. This process is not yet fully documented. The example script below, produced by Pieter Provoost, first indexes a polygon to the H3 spatial index, then queries a gridded version of the OBIS and GBIF data on AWS to get the species list, and finally fetches the taxonomy from [WoRMS](https://www.marinespecies.org) for every species, which can take some time.

```r
library(readr)
library(h3jsr)
library(sf)
library(duckdb)
library(DBI)
library(dplyr)

sf_use_s2(FALSE)

# Read the WKT from a text file, convert it to sf, and index it to H3 resolution 7
# (a WKT can be drawn at https://wktmap.com/)
wkt <- read_file("wkt_21773.txt")
geom <- st_as_sfc(wkt, crs = 4326)
cells <- data.frame(cell = polygon_to_cells(geom, 7)[[1]])

# Set up a duckdb connection and register the cells table
con <- dbConnect(duckdb())
dbSendQuery(con, "install httpfs; load httpfs;")
duckdb_register(con, "cells", cells)

# Join the list of cells with the gridded species dataset
species <- dbGetQuery(con, "
  select species, AphiaID
  from cells
  inner join read_parquet('s3://obis-products/speciesgrids/h3_7/*') h3 on cells.cell = h3.h3_07
  group by species, AphiaID
")

# Add the WoRMS taxonomy
id_batches <- split(species$AphiaID, ceiling(seq_along(species$AphiaID) / 50))
taxa_batches <- purrr::map(id_batches, worrms::wm_record)
taxa <- bind_rows(taxa_batches) %>%
  select(AphiaID, scientificname, phylum, class, order, family, genus, scientificName = scientificname)

# Get the Mollusca species, as an example
mollusca <- taxa %>%
  filter(phylum == "Mollusca")
```
