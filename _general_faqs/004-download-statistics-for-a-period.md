---
question: "Can I get download statistics for my datasets over a specific period, such as a fiscal year?"
category: "Access and download"
tags: [download, statistics, metrics, api, reporting, impact]
answerer:
  - "Steve Formel, OBIS Secretariat"
  - "OBIS Manual contributors"
sources: [011, manual-faq]
manual_commit: cd40408
manual_questions:
  - "How can I track use of datasets I've published?"
manual_hashes:
  - "32a348ce4ef1"
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "How do I get download metrics for all the datasets published by my organisation?"
  - "Does the OBIS API support a date range filter for downloads?"
  - "Can I count how many times my records were downloaded in a given year?"
  - "How can I track the use of the datasets I have published?"
  - "Which API endpoints give download counts?"
related: []
pinned: false
changelog: []
---

OBIS logs every download and exposes two read-only endpoints of the [OBIS API](https://api.obis.org) for the counts. Neither requires authentication. Both work for a dataset (`datasetid=<dataset-uuid>`) and, with `nodeid=<node-uuid>`, for the aggregate use of all the datasets published by a node. A feature request for a date filter on downloads by contributor, across several datasets, has been logged as an issue by the OBIS development team.

**Yearly download counts.** The `/metrics` endpoint gives per-year totals for a dataset:

```
https://api.obis.org/v3/metrics?datasetid=<dataset-uuid>
```

The response lists, for each year, the number of `records` served across all downloads of that year and the number of distinct `downloads`.

**Downloads within a time window.** For quarterly reports, annual reviews or any window that does not align with calendar years, use the `/metrics/downloads` endpoint with the optional `startdate` and `enddate` parameters. Leave them off to get the totals across all history.

```
https://api.obis.org/v3/metrics/downloads?datasetid=<dataset-uuid>&startdate=2026-01-01&enddate=2026-03-31
```

To see every individual download event with its time stamp, add `groupby=time`. This is useful for spotting usage patterns, for example how often the full dataset is downloaded compared with filtered subsets.

**Finding the dataset UUID.** The [UUID](https://manual.obis.org/identifiers.html) of a dataset appears in the address of its OBIS dataset page (`https://obis.org/dataset/<uuid>`), and in the `id` field of the results of `https://api.obis.org/v3/dataset?scientificname=<name>`.

**Requesting the numbers from the OBIS team.** If the endpoints above do not give you what you need, for example totals across all the datasets of a contributor for one period, the OBIS team can extract the figures for you. Write to helpdesk@obis.org, list the datasets you have published (or a few examples, so the team can identify all of them), and state the period you need, for example a fiscal year from 1 April to 31 March.

**What you receive.** For the chosen period, the team can report how many download events involved the records of your datasets, and how many of those events were downloads of a complete dataset. The download events can also be supplied with time stamps, so that you can explore them further.

**A caveat on interpretation.** The figures count download events. It is not possible to say for sure that the events came from unique users.
