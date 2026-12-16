---
identifier: models-species-distribution
lang: en
layout: page_narrow
permalink: /models/species-distribution/
shorttitle: Species distribution models
title: Species distribution models
---

<p class="mb-3"><a href="/models/" class="usecase-read-more">‹ Models</a></p>

# Species distribution models

<p class="intro">Species distribution models (SDMs) estimate where the environmental conditions are suitable for a species. OBIS fitted them for 12,039 marine species, for current conditions and for climate change scenarios up to the year 2100.</p>

<p><a href="/models/taxon/126436" class="badge badge-mapper">See an example: Atlantic cod</a> <a href="https://iobis.github.io/mpaeu_docs/" target="_blank" class="badge badge-mapper">Full documentation</a> <a href="https://products.obis.org/dataset/10-5281-zenodo-23018410" target="_blank" class="badge badge-mapper">See on the OBIS products catalogue</a></p>

## What is a species distribution model?

Even with the millions of records in OBIS, there are large gaps in our knowledge of where species live. An SDM helps to fill those gaps. It compares the places where a species has been recorded with the environmental conditions at those places, such as temperature, salinity, oxygen and depth. The model learns this relationship and uses it to estimate how suitable every other place in the ocean is for the species, including places that were never sampled.

<div class="model-flow">
<div class="model-flow-inputs">
<div class="model-flow-box">Environmental data<span>temperature, salinity, depth...</span></div>
<div class="model-flow-box">Species records<span>where the species was recorded</span></div>
</div>
<div class="model-flow-arrow">›</div>
<div class="model-flow-box model-flow-model">Model</div>
<div class="model-flow-arrow">›</div>
<div class="model-flow-box model-flow-result">Range map</div>
</div>

## What the maps show

SDMs show the **potential range** of a species: the areas where the environmental conditions are suitable for it. The real distribution of the species, especially at small scales, can be different, because the models do not include aspects such as competition between species, the presence of a specific type of seabed or the ability of the species to reach a place.

The values on the maps are a **relative suitability**, from 0 (low) to 100 (high). They are not a probability of occurrence: the models are fitted with presence-only records, which cannot tell us how likely it is to find the species at a given place.

## From records to a range map

The models predict suitability for the whole ocean, and a few steps turn that into a range map.

<div class="row row-cols-1 row-cols-sm-3 g-3 mb-3">
<div class="col">
<img src="/images/models-sdm-records.jpg" alt="Records of the Atlantic cod used to fit the model" class="img-fluid">
<p class="small mt-2"><strong>1. Records.</strong> The occurrence records of the species are used to fit the model.</p>
</div>
<div class="col">
<img src="/images/models-sdm.jpg" alt="Habitat suitability of the Atlantic cod" class="img-fluid">
<p class="small mt-2"><strong>2. Suitability.</strong> The model estimates how suitable each place is, from low to high.</p>
</div>
<div class="col">
<img src="/images/models-sdm-range.jpg" alt="Predicted range of the Atlantic cod" class="img-fluid">
<p class="small mt-2"><strong>3. Range.</strong> A threshold keeps only the most suitable areas, inside the region used to fit the model.</p>
</div>
</div>

- **Region of the model.** The model is fitted using the marine realms where the species occurs, plus the neighbouring ones, and the depth range of its records. The model predicts suitability everywhere, but the maps only show it inside this region, and the rest of the ocean is shown in grey.
- **Threshold.** To go from suitability to a range, a threshold is applied. **P10** is the suitability that 90% of the records are above, so it removes areas with marginal conditions. **MTP** (minimum training presence) is the lowest suitability found at any record, which gives a wider range. On the taxon page you can also divide the range in four classes of suitability, from the threshold to the maximum.

## Current conditions and forecasts

The environmental data come from [Bio-ORACLE](https://bio-oracle.org). The models are fitted with current conditions (2000 to 2020), and then used to predict the suitability under five climate scenarios (SSPs) for two decades, 2050 and 2100. On the taxon page, the **Compare with current** option shows a forecast side by side with the current conditions.

{:.table .table-nowrap-first}
| Scenario | Description |
|---|---|
| SSP1-2.6 | Low emissions |
| SSP2-4.5 | Intermediate emissions |
| SSP3-7.0 | High emissions |
| SSP4-6.0 | Intermediate emissions, unequal development |
| SSP5-8.5 | Very high emissions |

Forecasts show where conditions may become more or less suitable, not that the species will move there.

## How the models were built

The models were developed by OBIS within the [MPA Europe](https://mpa-europe.eu/) project, which concluded in 2025. The maps reflect the data available at that time (version 2, August 2025).

- **Records.** Occurrence records from OBIS and GBIF went through quality control. Models were fitted only for species with at least 30 records.
- **Environmental data.** Surface and mean-depth layers from Bio-ORACLE, plus other layers such as wave fetch, rugosity and distance to the coast. The set of variables depends on the group of the species (for example seabirds, mammals, photosynthesizers and others) and on its mode of life.
- **Algorithms.** Maxent, random forest and XGBoost, all under a point process framework, on a grid of about 5 km. When more than one algorithm produced a good model, an **ensemble** (the median of the models) was also made, together with an uncertainty layer.
- **Evaluation.** Models were tested with cross-validation using spatial blocks, and with independent data when available. The main metric is the continuous Boyce index (CBI), which is suited to presence-only data. A model was kept only if its mean CBI was at least 0.3, so some species have no SDM.

## Interpreting an SDM {#interpreting}

SDMs are useful tools, but they are a simplification of reality and they carry uncertainty. To assess a model critically:

- **Check the metrics.** The CBI, AUC and TSS are shown on the taxon page. Values close to 1 are better, and the CBI and TSS are better than random above 0.
- **Look at the response curves.** They show how the suitability changes with each environmental variable. Check that the variables that matter make sense for the species.
- **Think about the data.** Records are not collected evenly, and areas with few records may be poorly represented.
- **Look for a review.** Models can be reviewed by experts, and the result is shown on the taxon page. Models that have not been reviewed should be used with caution.
- **Remember that high suitability is not presence.** Dispersal limits, interactions with other species and sampling gaps are not in the model.

The documentation has a [step-by-step guide to interpret the outputs of the models](https://iobis.github.io/mpaeu_docs/understanding.html).

## Explore and download

To explore the models, search for a species on the [models page](/models/), or open the **Models** tab on the page of any taxon that has them. The same tab lists the maps and data that can be downloaded, and the documentation explains [how to access and use the files](https://iobis.github.io/mpaeu_docs/datause.html). The code is available in the [mpaeu_sdm](https://github.com/iobis/mpaeu_sdm) repository.

<br>
