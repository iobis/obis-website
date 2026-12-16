---
identifier: models
lang: en
layout: page_full
permalink: /models/
shorttitle: Species models
title: Species models
---

<section class="model-hero">
<div class="model-hero-text" markdown="1">

# Models

OBIS develops models from its occurrence records, extended measurements and environmental data, providing new layers of information to users. Range maps, for example, can show whether an area that has never been sampled could hold a species. Data collection trends show where and when sampling effort has been concentrated, which helps to reveal gaps and biases in what we know.

Search for a species below to see its models, or open the **Models** tab on the page of any taxon that has them.

<div id="model-search"></div>

</div>
<a href="/models/taxon/126436" class="model-hero-image">
<img src="/images/models-example.png" alt="Predicted range of the Atlantic cod in four classes of suitability">
<span class="model-hero-caption"><strong>Atlantic cod</strong> <em>Gadus morhua</em> <span>Species distribution model · current range</span></span>
</a>
</section>

<script src="/assets/script.js"></script>
<script src="/assets/models.js"></script>
<script>renderModelSearch("model-search")</script>

<section class="section-light pb-0">
<div class="container">

<div class="card model-card mb-4">
<div class="row g-0">
<div class="col-12 col-md-3 model-card-image">
<img src="/images/models-sdm.jpg" alt="Habitat suitability of the Atlantic cod predicted by a species distribution model">
</div>
<div class="col-12 col-md-9">
<div class="card-body">
<h2 class="h3 mb-3">Species distribution</h2>
<p>Species distribution models (SDMs) combine occurrence records with environmental data, such as temperature, salinity and depth, to estimate where marine species can potentially live. The same models can be used to forecast how distributions may shift under future climate change scenarios, up to the year 2100.</p>
<a href="/models/species-distribution/" class="usecase-read-more"><strong>Learn more about SDMs ›</strong></a>
</div>
</div>
</div>
</div>

<div class="card model-card mb-4">
<div class="row g-0">
<div class="col-12 col-md-3 model-card-image">
<img src="/images/models-thermal.jpg" alt="Thermal range of the Atlantic cod">
</div>
<div class="col-12 col-md-9">
<div class="card-body">
<h2 class="h3 mb-3">Thermal ranges</h2>
<p>Thermal ranges are simple models that look only at temperature. For each species, the sea temperature is extracted at its occurrence records, and the range between the 5th and 95th percentiles defines its thermal limits. The map then shows where the ocean is within those limits, now and under future climate scenarios. Because they use a single variable, thermal ranges are easy to interpret, but they do not account for other factors such as depth, salinity or food.</p>
</div>
</div>
</div>
</div>

<div class="card model-card mb-4">
<div class="row g-0">
<div class="col-12 col-md-3 model-card-image">
<img src="/images/models-trends.png" alt="Number of records of the Atlantic cod per year">
</div>
<div class="col-12 col-md-9">
<div class="card-body">
<h2 class="h3 mb-3">Data collection trends</h2>
<p>Data collection trends show how the number of records of a species has changed over time. Records in OBIS are not collected evenly: the sampling effort varies between regions and years, and this affects what we know about where a species lives. This view helps to tell apart real changes from changes in sampling effort. In development.</p>
</div>
</div>
</div>
</div>

</div>
</section>

<section class="section-dense pt-4">
<div class="container model-info" markdown="1">

## Interpreting models

Models are important tools, but they are generalisations of reality. They help us to fill gaps in our knowledge, but they are not observations, and they carry uncertainty that comes from the records, the method and the environmental data used.

Species distribution models show the *potential* range of a species, the areas where conditions are suitable, which does not mean that the species occurs everywhere within them. Thermal ranges look at temperature only. Compare the maps with the OBIS records, check the metrics and the response curves on the taxon page, and read how each model should be interpreted: for SDMs, start with [interpreting an SDM](/models/species-distribution/#interpreting).

## Model quality

Each model comes with metrics that describe how well it predicts the records that were not used to fit it, such as the continuous Boyce index (CBI), the AUC and the TSS, and with the curves that show how the species responds to each environmental variable. Both are shown on the taxon page. In the MPA Europe SDMs, a model was kept only if it reached a minimum quality, so not every species has a model.

Models can also be reviewed by experts, and the result of the review is shown on the taxon page. Models that have not been reviewed should be used with caution.

## Contributing

OBIS is a global community and your input is welcome. Do you have an idea for a model that we could have on OBIS, or does your research group produce models that could be of broader interest? Or have you spotted something that does not look correct in a certain model? Write to us at [helpdesk@obis.org](mailto:helpdesk@obis.org).

</div>
</section>
