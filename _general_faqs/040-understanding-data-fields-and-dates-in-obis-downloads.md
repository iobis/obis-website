---
question: "What do sampleSizeValue, eventDate and the date_start, date_mid and date_end columns mean in an OBIS download?"
category: "Access and download"
tags: [fields, darwin-core, dates, eventdate, samplesizevalue, abundance, unix-timestamp, download]
answerer:
  - "Steve Formel, OBIS Secretariat"
  - "Elizabeth Lawrence, OBIS Secretariat"
  - "OBIS Manual contributors"
sources: [070, manual-faq]
manual_commit: cd40408
manual_questions:
  - "What is the difference between individualCount, and organismQuantity, and which one should I use?"
  - "The dates look unusual in the download file. What are these, how do I convert them, and/or how do I obtain separate elements from them (e.g. month)?"
manual_hashes:
  - "cf9b4f76695f"
  - "04bcc35287c9"
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Why do the date columns show very large numbers when I open the file in Excel?"
  - "How do I convert date_start, date_mid and date_end to normal dates?"
  - "Is sampleSizeValue the abundance, the biomass or the volume of water sampled?"
  - "Does OBIS have abundance or biomass data?"
  - "What is the difference between individualCount and organismQuantity, and which one should I use?"
  - "How do I get the month from the OBIS date columns?"
related:
  - "009-abundance-and-biomass-missing-in-download"
pinned: false
changelog: []
---

The [OBIS manual](https://manual.obis.org) is the best starting point to understand the data standards that OBIS uses, [Darwin Core](https://manual.obis.org/darwin_core.html) and [EML](https://manual.obis.org/eml.html). The most common questions about the fields of a download are answered below.

**sampleSizeValue.** This is a Darwin Core term for the size of a sample, such as a time duration, a length, an area or a volume. It is always accompanied by [`sampleSizeUnit`](https://dwc.tdwg.org/terms/#dwc:sampleSizeUnit), and you have to read the two fields together to understand the value. It is not the number or biomass of individuals. If a dataset has no `sampleSizeUnit`, contact the data provider with your question. See the Darwin Core quick reference for [sampleSizeValue](https://dwc.tdwg.org/terms/#dwc:sampleSizeValue) and [sampleSizeUnit](https://dwc.tdwg.org/terms/#dwc:sampleSizeunit).

**Abundance and biomass.** OBIS does have abundance and biomass data. Look at the fields [`individualCount`](https://dwc.tdwg.org/terms/#dwc:individualCount), [`organismQuantity`](https://dwc.tdwg.org/terms/#dwc:organismQuantity) and [`organismQuantityType`](https://dwc.tdwg.org/terms/#dwc:organismQuantityType). Sometimes additional abundance measures, such as the mass of an entire catch, are reported in the [Extended MeasurementOrFact](https://manual.obis.org/format_emof.html) extension.

**individualCount or organismQuantity?** The Darwin Core term `individualCount` is used simply to document the *number of individuals* present at the time the occurrence happened. `organismQuantity` is used to record *any type* of quantity related to an organism or occurrence, and `organismQuantityType` states which type it is: the number of individuals, the percentage cover, the biomass, the cover-abundance on the Braun-Blanquet scale, and so on. Both terms can be placed in the Occurrence table, but OBIS recommends also populating them in the eMoF table, because the terms are standardised there and because you can link them to sampling events and factual sampling information.

**eventDate.** This is the Darwin Core term for the date on which the event occurred. The event is defined by the data provider, so you need to look at the dataset to understand what it represents. For example, it can be a scuba diver taking a picture, a fisheries trawl or an [ROV](https://oceanservice.noaa.gov/facts/rov.html) dive. This flexibility may seem counterintuitive, but it is what allows all the data to be integrated and accessed through OBIS.

**Date format.** All dates follow the [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) format, which is generally `YYYY-MM-DD`, although some variation is allowed for ranges and for time zones. If you open the file in a tool that guesses at the content, such as [Excel](https://www.microsoft.com/en-us/microsoft-365/excel), dates can be misinterpreted, so it is better to use a tool that does not, for example [Modern CSV](https://www.moderncsv.com).

**The date_start, date_mid and date_end columns.** These columns contain numeric Unix timestamps, calculated from the ISO date in the [`eventDate`](https://dwc.tdwg.org/terms/#dwc:eventDate) column. To convert them:

- **In Excel,** use the formula `=(E2/86400000)+DATE(1970,1,1)`, replacing `E2` with the cell that holds the value. If you still see numbers after applying it, set the cell format to Date.
- **To get the month,** for example for seasonal analyses, apply `=MONTH(H2)` in Excel to the converted date cell, replacing `H2` with the cell that holds the date.
- **In R,** use the `as_datetime` function of the [lubridate](https://lubridate.tidyverse.org/reference/as_date.html) package.
- **Online,** you can use a timestamp converter such as [unixtimestamp.com](https://www.unixtimestamp.com/).
