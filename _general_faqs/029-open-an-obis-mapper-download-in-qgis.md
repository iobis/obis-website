---
question: "How do I open an OBIS mapper download in QGIS now that it is a TSV file?"
category: "Access and download"
tags: [mapper, download, tsv, csv, qgis, gis, delimited-text]
answerer:
  - "Pieter Provoost, OBIS Secretariat"
  - "Silas Principe, OBIS Secretariat"
sources: [051, 072]
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Why did the mapper download change from CSV to TSV?"
  - "Why can I not select latitude and longitude as X and Y when loading the file in QGIS?"
  - "Why do the same records appear twice from different datasets in my download?"
related:
  - "002-dataset-differs-between-gbif-and-obis"
pinned: false
changelog: []
---

**Why the format changed.** Downloads from the [OBIS mapper](https://mapper.obis.org) recently changed from [CSV](https://manual.obis.org/formatting.html) to [TSV](https://www.iana.org/assignments/media-types/text/tab-separated-values) (tab-separated values), because users had problems parsing some larger CSV downloads. Opening a TSV file should not be very different from opening the older CSV files.

**Loading the file in QGIS.** In [QGIS](https://qgis.org), go to Layer > Add Layer > Add Delimited Text Layer, and make sure you select **tab** as a custom delimiter. If the delimiter is not set correctly, the columns are not split, and the dropdowns for the X and Y fields only offer generic field names instead of the longitude and latitude columns. Converting the file to CSV manually is not necessary and can scramble columns and rows. The procedure was tested with QGIS 3.42 and should work in earlier versions. If it still does not work, the helpdesk can look at your file.

**Importing and projecting the points.** When you import the file, assign the right columns to X and Y (and optionally Z). The coordinate reference system (CRS) of the point data is [EPSG:4326](https://epsg.io/4326) ([WGS84](https://manual.obis.org/FAQ.html), a longitude and latitude projection). If points do not line up with other layers, such as a raster of sea surface temperature or [OpenStreetMap](https://www.openstreetmap.org), check that the other layer and the project use a global EPSG:4326 projection, because layers in another CRS can be misaligned.

**Filtering by area and time.** To work with a specific area and period, an approach that works well is to download all the data of the species for a wider area from the mapper (use "Save" and then download), import it in QGIS, and filter by area and by year there. For the year, use the column `date_year`, which is more complete than `year`.

**Records that appear twice.** If two datasets in a download have the same number of records, they can be duplicates. For example, one copy may come straight from a national node, and the other may arrive via a regional node. If you find such a case, report it to the helpdesk (helpdesk@obis.org) so that the OBIS team can investigate.
