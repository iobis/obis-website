import asyncio

import httpx
from fastapi import APIRouter
from fastapi.responses import RedirectResponse
from lib import api_get

router = APIRouter()

STAC_ITEM_URL = (
    "https://obis-maps.s3.us-east-1.amazonaws.com/sdm/stac/species-catalog/species-mpaeu/"
    "species-mpaeu-collection/taxonid={taxon_id}/taxonid={taxon_id}.json"
)

SCENARIOS = {
    "ssp126": "SSP1-2.6",
    "ssp245": "SSP2-4.5",
    "ssp370": "SSP3-7.0",
    "ssp460": "SSP4-6.0",
    "ssp585": "SSP5-8.5",
}

PERIODS = {"dec50": "2050", "dec100": "2100"}

MODELS_DOCUMENTATION_URL = "https://iobis.github.io/mpaeu_docs/"

# models will have several versions, served by an API; for now everything is version 1
MODEL_VERSIONS = {
    "sdm": {"version": "v1", "url": MODELS_DOCUMENTATION_URL},
    "thermal": {"version": "v1", "url": MODELS_DOCUMENTATION_URL},
}

# the layer used for the environmental data depends on the mode of life of the species
HABITAT_DEPTHS = {
    "depthsurf": "Surface layers (pelagic)",
    "depthmean": "Mean-depth layers (benthic or demersal)",
}

# asset name -> (label, model name in the thresholds file)
METHODS = {
    "ensemble": ("Ensemble", "ensemble"),
    "maxent": ("Maxent", "maxent"),
    "rf_classification_ds": ("Random forest", "rf"),
    "xgboost": ("XGBoost", "xgboost"),
}


def unbox(value):
    """R's toJSON wraps scalars in single-element arrays."""
    if isinstance(value, list):
        return unbox(value[0]) if len(value) == 1 else [unbox(v) for v in value]
    if isinstance(value, dict):
        return {k: unbox(v) for k, v in value.items()}
    return value


async def get_optional_json(asset, fetch):
    if not asset:
        return {}
    try:
        return await fetch(asset["href"], timeout=4)
    except Exception as e:
        print(e)
        return {}


def get_layers(assets):
    def href(key):
        return assets.get(key, {}).get("href")

    methods = []
    for method, (label, threshold_model) in METHODS.items():
        current = href(f"method={method}_scen=current_what=prediction")
        if not current:
            continue
        forecasts = {}
        uncertainty_forecasts = {}
        for scenario in SCENARIOS:
            for period in PERIODS:
                url = href(f"method={method}_scen={scenario}_{period}_what=prediction")
                if url:
                    forecasts[f"{scenario}_{period}"] = url
                uncertainty_url = href(f"method={method}_scen={scenario}_{period}_what=uncertainty")
                if uncertainty_url:
                    uncertainty_forecasts[f"{scenario}_{period}"] = uncertainty_url
        methods.append({
            "id": method,
            "label": label,
            "thresholdModel": threshold_model,
            "current": current,
            "forecasts": forecasts,
            "uncertainty": href(f"method={method}_scen=current_what=uncertainty"),
            "uncertaintyForecasts": uncertainty_forecasts,
        })

    return {
        "methods": methods,
        "thermal": href("what=thermenvelope"),
        "thermmetrics": href("what=thermmetrics"),
        "mask": href("what=mask"),
        "shape": href("what=shape"),
        "mess": href("what=mess"),
        "fitocc": href("what=fitocc"),
        "thresholds": href("what=thresholds"),
        "cvmetrics": href("method=ensemble_what=cvmetrics"),
        "respcurves": href("method=ensemble_what=respcurves"),
        "varimportance": href("method=ensemble_what=varimportance"),
        "versions": MODEL_VERSIONS,
    }


def get_downloads(assets):
    def pick(keys):
        return [assets[key] for key in keys if key in assets]

    current = [f"method={m}_scen=current_what={w}" for m in METHODS for w in ["prediction", "uncertainty"]]
    current.append("what=thermenvelope")

    forecasts = []
    for scenario, scenario_label in SCENARIOS.items():
        for period, period_label in PERIODS.items():
            prefix = f"method=ensemble_scen={scenario}_{period}_what="
            files = {w: assets.get(prefix + w) for w in ["prediction", "uncertainty"]}
            if files["prediction"]:
                forecasts.append({"scenario": scenario_label, "period": period_label, **files})

    data = [f"method=ensemble_what={w}" for w in ["cvmetrics", "varimportance", "respcurves"]]
    data += ["what=thresholds", "what=thermmetrics", "what=fitocc", "what=log", "what=experteval"]

    return {
        "current": pick(current + ["what=mask"]),
        "forecasts": forecasts,
        "data": pick(data),
    }


def get_review(experteval):
    if unbox(experteval.get("status")) != "evaluated":
        return None
    summary = unbox(experteval.get("summary") or {})
    score = summary.get("average_score")
    evaluators = summary.get("evaluators") or []
    return {
        "quality": None if score is None else "Good" if score <= 2 else "Average" if score <= 4 else "Poor",
        "evaluators": evaluators if isinstance(evaluators, list) else [evaluators],
    }


@router.get("/taxon/{taxon_id}")
async def models_taxon(taxon_id: int):
    return RedirectResponse(url=f"/taxon/{taxon_id}#models")


async def get_models_context(taxon_id, fetch=api_get):
    """Everything the models tab needs, or None if the taxon has no models."""
    stac_url = STAC_ITEM_URL.format(taxon_id=taxon_id)
    try:
        item = await fetch(stac_url, timeout=4)
        assets = item["assets"]
        layers = get_layers(assets)

        has_sdm = bool(layers["methods"]) and bool(layers["thresholds"])
        if not layers["mask"] or not (has_sdm or layers["thermal"]):
            return None

        log, experteval = await asyncio.gather(
            get_optional_json(assets.get("what=log"), fetch),
            get_optional_json(assets.get("what=experteval"), fetch),
        )

        log = unbox(log)
        variables = (log.get("model_details") or {}).get("variables") or []

        return {
            "layers": layers,
            "downloads": get_downloads(assets),
            "log": log,
            "variables": variables if isinstance(variables, list) else [variables],
            "depth": HABITAT_DEPTHS.get(log.get("hab_depth")),
            "review": get_review(experteval),
            "stac_url": stac_url,
        }
    except httpx.HTTPStatusError:
        return None  # taxa without models are the norm, not an error
    except Exception as e:
        print(e)
        return None
