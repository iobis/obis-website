---
question: "How can I download the full OBIS dataset for free?"
category: "Access and download"
tags: [download, full-dataset, aws, open-data, parquet, s3]
answerer:
  - "Pieter Provoost, OBIS Secretariat"
  - "OBIS Manual contributors"
sources: [038, manual-faq]
manual_commit: cd40408
manual_questions:
  - "How do I load the full (.csv) export of OBIS data?"
manual_hashes:
  - "d80c273ea863"
date_added: 2026-11-04
date_updated: 2026-11-04
also_asked:
  - "Do I need a paid AWS account to download OBIS data?"
  - "Where can I find the full OBIS dataset in bulk?"
  - "How do I load the full OBIS CSV export?"
related:
  - "010-robis-error-when-pulling-large-datasets"
pinned: false
changelog: []
---

You do not need an AWS account to download the full OBIS dataset. After installing the AWS command line interface ([AWS CLI](https://aws.amazon.com/cli/)), you can download the data without signing in, thanks to the `--no-sign-request` flag:

```bash
aws s3 sync --no-sign-request s3://obis-open-data/occurrence/ ./occurrence/
```

The data are provided as [Parquet](https://parquet.apache.org) files in the OBIS open data bucket, and individual datasets can be downloaded in the same way. Further documentation is available on the [OBIS data access page](https://obis.org/data/access/).

**Loading the full CSV export.** Loading the entire OBIS dataset as a [CSV](https://manual.obis.org/formatting.html) file uses a lot of memory and is probably not feasible on most desktop computers. Depending on your use case, you can process the data in smaller batches, or load the dataset into a local database such as SQLite and analyse it with SQL queries. Otherwise, use the Parquet download from the [OBIS data access page](https://obis.org/data/access/) instead of the CSV. In R, you can work with Parquet files with the [arrow](https://arrow.apache.org/docs/r/) package. There is a short [tutorial on working with Parquet files in R](https://resources.obis.org/tutorials/arrow-obis/), and an example application in the first code block of the [diversity indicators notebook](https://iobis.github.io/notebook-diversity-indicators/).
