---
identifier: models
lang: en
layout: page_narrow
permalink: /models/
shorttitle: Species models
title: Species models
---

# Species models

OBIS combines its occurrence records with environmental data to model where marine species can live, now and under future climate scenarios. The models were developed within the [MPA Europe](https://mpa-europe.eu/) project and are available for the species with enough data to be modelled.

To see the models of a species, search for it and open the **Models** tab on its taxon page. For example, try the [Atlantic cod (*Gadus morhua*)](/models/taxon/126436).

## Types of models

{:.table .table-nowrap-first}
| Model | What it shows | Based on |
|---|---|---|
| Species distribution model (SDM) | Areas where the environmental conditions are suitable for the species | Occurrence records and environmental variables such as temperature, salinity and oxygen. Several algorithms are combined into an ensemble model. |
| Thermal range | Areas where the sea temperature is within the range in which the species has been recorded | Sea temperature at the occurrence records, from Bio-ORACLE |

## Current conditions and forecasts

Each model is available for current conditions (**Range** tab) and for forecasts (**Forecasts** tab), for the years 2050 and 2100 under five climate scenarios (SSP1-2.6, SSP2-4.5, SSP3-7.0, SSP4-6.0 and SSP5-8.5). The **Compare with current** option shows a forecast side by side with the current conditions.

## How to read the maps

- **Range** shows the areas predicted as suitable for the species, using a threshold on the predicted suitability. **Continuous** shows the suitability itself, from 0 to 100.
- The threshold can be **P10** (the 10th percentile of the suitability at the training records, so that 90% of them are inside the range) or **MTP** (the lowest suitability at any of the training records, which gives a wider range).
- Grey areas of the ocean are outside the region used to fit the model.
- **OBIS records** are the occurrence records in OBIS, and can be filtered, for example to leave out eDNA records. **Training records** are the records used to fit the model.

Show the advanced options on the taxon page for further thresholds, the choice of model and of mask, and all the model metrics.

## Model quality

Each model comes with metrics that describe how well it predicts the records that were not used to fit it, and with the curves that show how the species responds to each environmental variable. Models can also be reviewed by experts. Models that have not been reviewed should be used with caution.

## More information

- [Documentation of the models](https://iobis.github.io/mpaeu_docs/)
- [How to interpret the outputs of the models](https://iobis.github.io/mpaeu_docs/understanding.html)
- [Code of the models](https://github.com/iobis/mpaeu_sdm)
