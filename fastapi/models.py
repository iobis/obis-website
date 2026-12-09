import asyncio

from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from jinja2 import Environment, FileSystemLoader
from lib import api_get

router = APIRouter()

templates = Environment(loader=FileSystemLoader("templates"), autoescape=True)
shell_templates = Jinja2Templates(directory="static")

EXAMPLE_TAXON_ID = 126436  # Gadus morhua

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


async def get_optional_json(asset):
    if not asset:
        return {}
    try:
        return await api_get(asset["href"])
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
        for scenario in SCENARIOS:
            for period in PERIODS:
                url = href(f"method={method}_scen={scenario}_{period}_what=prediction")
                if url:
                    forecasts[f"{scenario}_{period}"] = url
        methods.append({
            "id": method,
            "label": label,
            "thresholdModel": threshold_model,
            "current": current,
            "forecasts": forecasts,
        })

    return {
        "methods": methods,
        "thermal": href("what=thermenvelope"),
        "thermmetrics": href("what=thermmetrics"),
        "mask": href("what=mask"),
        "fitocc": href("what=fitocc"),
        "thresholds": href("what=thresholds"),
        "cvmetrics": href("method=ensemble_what=cvmetrics"),
        "respcurves": href("method=ensemble_what=respcurves"),
        "varimportance": href("method=ensemble_what=varimportance"),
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


@router.get("")
async def models_index():
    return RedirectResponse(url=f"/models/{EXAMPLE_TAXON_ID}")


@router.get("/{taxon_id}", response_class=HTMLResponse)
async def models(request: Request, taxon_id: int):
    try:
        stac_url = STAC_ITEM_URL.format(taxon_id=taxon_id)
        item, data = await asyncio.gather(
            api_get(stac_url),
            api_get(f"https://api.obis.org/taxon/{taxon_id}"),
        )

        assets = item["assets"]
        layers = get_layers(assets)

        has_sdm = bool(layers["methods"]) and bool(layers["thresholds"])
        if not data.get("results") or not layers["mask"] or not (has_sdm or layers["thermal"]):
            raise HTTPException(status_code=404, detail="Model not found")

        taxon = data["results"][0]

        log, experteval = await asyncio.gather(
            get_optional_json(assets.get("what=log")),
            get_optional_json(assets.get("what=experteval")),
        )

        models_block = templates.get_template("models.html").render(
            taxon=taxon,
            layers=layers,
            downloads=get_downloads(assets),
            log=unbox(log),
            review=get_review(experteval),
            stac_url=stac_url,
        )

        return shell_templates.TemplateResponse(
            request=request,
            name="portal/index.html",
            context={
                "title": f"{taxon['scientificName']} distribution model",
                "content": models_block
            }
        )
    except Exception as e:
        print(e)
        raise HTTPException(status_code=404, detail="Model not found")
