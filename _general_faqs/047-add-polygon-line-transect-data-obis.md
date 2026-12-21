---
question: "Can I add polygon or line transect data to OBIS?"
category: "Data formatting"
tags: [footprintwkt, polygons, transects, coordinates, formatting]
answerer:
  - "OBIS Manual contributors"
sources: [manual-faq]
manual_commit: cd40408
manual_questions:
  - "Can I add polygon or line transect data to OBIS?"
manual_hashes:
  - "252bf66223e4"
date_added: 2026-11-05
date_updated: 2026-11-05
also_asked:
  - "How do I record tracks, tows or trawls in OBIS?"
  - "What can I do when the exact location is not known?"
related: []
pinned: false
changelog: []
---

Yes. Polygons, lines, or combinations of polygon, line and point data can be added to OBIS by using the `footprintWKT` field. It can be used to record tracks, transects, tows, trawls and habitat extent, or when an exact location is not known. The midpoints of polygons can be added to the required fields [`decimalLongitude`](https://dwc.tdwg.org/terms/#dwc:decimalLongitude) and [`decimalLatitude`](https://dwc.tdwg.org/terms/#dwc:decimalLatitude).

[WKT](https://en.wikipedia.org/wiki/Well-known_text_representation_of_geometry) strings can be generated with the [OBIS map tool](https://obis.org/maptool). The tool can also calculate a midpoint and a radius, which are added to `decimalLongitude`, `decimalLatitude` and `coordinateUncertaintyInMeters` respectively. There is also an [`obistools` R function](https://github.com/iobis/obistools#calculate-centroid-and-radius-for-wkt-geometries) to calculate the centroid and radius for WKT geometries.
