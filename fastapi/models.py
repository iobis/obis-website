import asyncio
import re

import httpx
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException
from fastapi.responses import HTMLResponse, RedirectResponse
from jinja2 import Environment, FileSystemLoader
from lib import api_get

router = APIRouter()

templates = Environment(loader=FileSystemLoader("templates"))

STAC_ITEM_URL = (
    "https://obis-maps.s3.us-east-1.amazonaws.com/sdm/stac/species-catalog/species-mpaeu/"
    "species-mpaeu-collection/taxonid={taxon_id}/taxonid={taxon_id}.json"
)

# First batch of species that get a models tab (from scripts/model_selection/annotations.csv).
# Empty it to allow every taxon that has models in the STAC catalog.
MODEL_TAXA = {
    137115: "Delphinapterus leucas",
    137101: "Lagenorhynchus albirostris",
    137080: "Halichoerus grypus",
    126441: "Pollachius virens",
    137131: "Fratercula arctica",
    107649: "Pandalus borealis",
    137189: "Hydrobates pelagicus",
    126505: "Gasterosteus aculeatus",
    104464: "Calanus finmarchicus",
    159019: "Pagophilus groenlandicus",
    126437: "Melanogrammus aeglefinus",
    127023: "Scomber scombrus",
    137133: "Uria aalge",
    126438: "Merlangius merlangus",
    127186: "Salmo salar",
    126461: "Molva molva",
    145771: "Palmaria palmata",
    107254: "Nephrops norvegicus",
    137128: "Alca torda",
    135301: "Cyanea capillata",
    145546: "Fucus serratus",
    145548: "Fucus vesiculosus",
    494791: "Sargassum muticum",
    137077: "Odobenus rosmarus",
    126417: "Clupea harengus",
    145625: "Chondrus crispus",
    107315: "Chionoecetes opilio",
    137074: "Somateria mollissima",
    137117: "Phocoena phocoena",
    126436: "Gadus morhua",
}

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


# the expert questionnaire: number of levels of each question (1 is the best) and a short label for each level
REVIEW_QUESTIONS = {
    "1": (4, {1: "Fine-scale knowledge", 2: "Broad-scale knowledge", 3: "Some knowledge", 4: "Little knowledge"}),
    "2": (4, {1: "Robust", 2: "Some discrepancies", 3: "Somewhat accurate", 4: "Not accurate"}),
    "3": (5, {1: "Robust", 2: "Some errors", 3: "Somewhat accurate", 4: "Large inconsistencies", 5: "Not correct"}),
    "4": (3, {1: "Agree", 2: "Partly agree", 3: "Largely disagree"}),
}

# what is shown: data (question 2) and prediction (questions 3 and 4)
REVIEW_ASPECTS = [
    {"id": "records", "group": "Data", "question": "2", "title": "Records match the real distribution"},
    {"id": "range", "group": "Prediction", "question": "3", "title": "Predicted range matches the expert view"},
    {"id": "models", "group": "Prediction", "question": "4", "title": "Other models agree with the main one"},
]

REVIEW_NOTE_KEYS = ("annotation", "annotations", "note", "notes", "comment", "comments")


def parse_review_answer(question, text):
    """'2 – Some errors (long description)' -> level, filled dots, short label and the description."""
    levels, labels = REVIEW_QUESTIONS[question]
    match = re.match(r"\s*(\d+)\s*[–-]\s*(.*)", text if isinstance(text, str) else "", re.S)
    if not match:
        return None
    score = int(match.group(1))
    rest = match.group(2).strip()
    split = rest.find(" (")
    title = rest[:split] if split > 0 else rest
    description = rest[split + 2:].rstrip(")") if split > 0 else ""
    return {
        "score": score,
        "levels": levels,
        "filled": max(0, min(levels, levels - score + 1)),
        "label": labels.get(score, title),
        "description": description or title,
    }


def get_review(experteval):
    """The review level of a model (none, modeller or expert) and, for experts, what each evaluator said."""
    experteval = unbox(experteval or {})
    status = experteval.get("status")
    level = "expert" if status == "evaluated" else "modeller" if status == "modeller-evaluated" else "none"
    review = {"level": level, "note": None, "evaluators": [], "aspects": REVIEW_ASPECTS, "disagree": {}}
    summary = experteval.get("summary") if isinstance(experteval.get("summary"), dict) else {}

    if level == "modeller":
        for source in (summary, experteval):
            note = next((source[key] for key in REVIEW_NOTE_KEYS if isinstance(source.get(key), str) and source[key].strip()), None)
            if note:
                review["note"] = note.strip()
                break

    if level == "expert":
        evaluations = experteval.get("evaluations")
        if isinstance(evaluations, dict):  # unbox turns a single evaluator into a dict
            evaluations = [evaluations]
        for evaluation in evaluations if isinstance(evaluations, list) else []:
            if not isinstance(evaluation, dict):
                continue
            answers = {}
            for key, value in evaluation.items():
                match = re.match(r"\s*(\d)\.", key)
                if match and match.group(1) in REVIEW_QUESTIONS:
                    answers[match.group(1)] = parse_review_answer(match.group(1), value)
            review["evaluators"].append({
                "name": evaluation.get("Evaluator") or "Anonymous",
                "knowledge": answers.get("1"),
                "answers": {aspect["id"]: answers.get(aspect["question"]) for aspect in REVIEW_ASPECTS},
            })
        if not review["evaluators"]:
            names = summary.get("evaluators") or []
            review["evaluators"] = [{"name": name, "knowledge": None, "answers": {}} for name in (names if isinstance(names, list) else [names])]
        for aspect in REVIEW_ASPECTS:
            scores = [e["answers"][aspect["id"]]["score"] for e in review["evaluators"] if e["answers"].get(aspect["id"])]
            review["disagree"][aspect["id"]] = len(scores) > 1 and max(scores) - min(scores) >= 2
    return review


@router.get("/taxon/{taxon_id}")
async def models_taxon(taxon_id: int):
    return RedirectResponse(url=f"/taxon/{taxon_id}#models")


@router.get("/taxon/{taxon_id}/report", response_class=HTMLResponse)
async def models_report(taxon_id: int):
    """A page made to be printed as a PDF. The maps show what the person was looking at, which is in the query string."""
    data, models = await asyncio.gather(
        api_get(f"https://api.obis.org/taxon/{taxon_id}"),
        get_models_context(taxon_id, api_get),
        return_exceptions=True,
    )
    if isinstance(data, Exception) or not data.get("results") or isinstance(models, Exception) or not models:
        raise HTTPException(status_code=404, detail="No models for this taxon")

    html = templates.get_template("models_report.html").render(
        taxon=data["results"][0],
        models=models,
        generated_at=datetime.now(timezone.utc).strftime("%d %B %Y").lstrip("0"),
    )
    return HTMLResponse(html)


async def get_models_context(taxon_id, fetch=api_get):
    """Everything the models tab needs, or None if the taxon has no models or is not
    in the first batch."""
    if MODEL_TAXA and int(taxon_id) not in MODEL_TAXA:
        return None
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
        review = get_review(experteval)
        layers["reviewLevel"] = review["level"]
        variables = (log.get("model_details") or {}).get("variables") or []

        return {
            "layers": layers,
            "downloads": get_downloads(assets),
            "log": log,
            "variables": variables if isinstance(variables, list) else [variables],
            "depth": HABITAT_DEPTHS.get(log.get("hab_depth")),
            "review": review,
            "stac_url": stac_url,
        }
    except httpx.HTTPStatusError:
        return None  # taxa without models are the norm, not an error
    except Exception as e:
        print(e)
        return None
