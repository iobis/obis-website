# Run from fastapi/:
#   pip install -r ../requirements-dev.txt fastapi uvicorn jinja2 httpx starlette itsdangerous
#   ln -sfn ../_site static   # or let conftest write a minimal shell
#   PYTHONPATH=. pytest -q

import asyncio
import sys
import time
from pathlib import Path

import httpx
import pytest
from fastapi import FastAPI
from httpx import ASGITransport

# Ensure fastapi/ is on the path when pytest collects from tests/
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import dataset as dataset_mod
import lib
import models as models_mod
import taxon as taxon_mod


pytestmark = pytest.mark.asyncio

DATASET_ID = "test-dataset-id"
DATASET_TITLE = "Test Dataset Title"


def _make_app():
    """Minimal app with SSR routes only (avoids auth/doi deps)."""
    app = FastAPI()
    app.include_router(dataset_mod.router, prefix="/dataset")
    app.include_router(taxon_mod.router, prefix="/taxon")
    app.include_router(models_mod.router, prefix="/models")
    return app


@pytest.fixture
async def client():
    transport = ASGITransport(app=_make_app())
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


def _dataset_fixture():
    return {
        "id": DATASET_ID,
        "title": DATASET_TITLE,
        "abstract": "An abstract",
        "nodes": [],
        "statistics": {"Occurrence": 100},
        "contacts": [],
    }


async def test_hang_regression_slow_dataset_does_not_block_taxon(client, monkeypatch):
    """A slow SSR fetch must not block concurrent requests on the event loop."""

    async def slow_metadata(dataset_id: str):
        await asyncio.sleep(2)
        return _dataset_fixture()

    async def fast_stats(filters):
        return {"taxa": 1, "species": 1}

    async def fast_qc(filters):
        return {"fields": {}, "flags": {}}

    async def fast_vars(filters):
        return []

    async def fast_taxon_api(url: str, **kwargs):
        return {
            "results": [
                {
                    "scientificName": "Acropora cervicornis",
                    "taxonRank": "Species",
                    "taxonomicStatus": "accepted",
                    "taxonID": 123,
                }
            ]
        }

    async def no_identifiers(dataset_id: str):
        return []

    monkeypatch.setattr(dataset_mod, "get_metadata", slow_metadata)
    monkeypatch.setattr(dataset_mod, "get_statistics", fast_stats)
    monkeypatch.setattr(dataset_mod, "get_quality_statistics", fast_qc)
    monkeypatch.setattr(dataset_mod, "get_dataset_variables", fast_vars)
    monkeypatch.setattr(dataset_mod, "get_alternate_identifiers", no_identifiers)
    monkeypatch.setattr(taxon_mod, "api_get", fast_taxon_api)

    async def timed_taxon():
        start = time.perf_counter()
        await asyncio.sleep(0.05)
        resp = await client.get("/taxon/123")
        elapsed = time.perf_counter() - start
        return resp, elapsed

    dataset_task = asyncio.create_task(client.get(f"/dataset/{DATASET_ID}"))
    taxon_task = asyncio.create_task(timed_taxon())

    dataset_resp, (taxon_resp, taxon_elapsed) = await asyncio.gather(
        dataset_task, taxon_task
    )

    assert dataset_resp.status_code == 200
    assert taxon_resp.status_code == 200
    assert "Acropora cervicornis" in taxon_resp.text
    assert taxon_elapsed < 0.5, f"taxon took {taxon_elapsed:.3f}s; event loop likely blocked"


async def test_timeout_fail_fast(client, monkeypatch):
    """Dataset SSR returns within a short timeout budget instead of hanging."""

    async def timing_out_api(url: str, **kwargs):
        await asyncio.sleep(0.25)
        raise httpx.TimeoutException("upstream timeout")

    monkeypatch.setattr(dataset_mod, "api_get", timing_out_api)

    start = time.perf_counter()
    resp = await client.get(f"/dataset/{DATASET_ID}")
    elapsed = time.perf_counter() - start

    assert resp.status_code == 200
    assert "Dataset not found" in resp.text or DATASET_ID in resp.text
    assert elapsed < 1.0, f"took {elapsed:.3f}s; expected fail-fast within ~1s"


async def test_graceful_degrade_when_secondary_calls_fail(client, monkeypatch):
    """Metadata still renders when stats / QC / variables fail."""

    async def ok_metadata(dataset_id: str):
        return _dataset_fixture()

    async def fail_stats(filters):
        return None

    async def fail_qc(filters):
        return None

    async def fail_vars(filters):
        return None

    async def no_identifiers(dataset_id: str):
        return []

    monkeypatch.setattr(dataset_mod, "get_metadata", ok_metadata)
    monkeypatch.setattr(dataset_mod, "get_statistics", fail_stats)
    monkeypatch.setattr(dataset_mod, "get_quality_statistics", fail_qc)
    monkeypatch.setattr(dataset_mod, "get_dataset_variables", fail_vars)
    monkeypatch.setattr(dataset_mod, "get_alternate_identifiers", no_identifiers)

    resp = await client.get(f"/dataset/{DATASET_ID}")
    assert resp.status_code == 200
    assert DATASET_TITLE in resp.text


async def test_happy_path_mocked(client, monkeypatch):
    """Full mocked dataset page returns metadata and statistics."""

    async def ok_metadata(dataset_id: str):
        return _dataset_fixture()

    async def ok_stats(filters):
        return {"taxa": 42, "species": 7, "yearrange": [2000, 2020]}

    async def ok_qc(filters):
        return {"fields": {}, "flags": {}}

    async def ok_vars(filters):
        return [{"key": "temperature|http://example.org/temp"}]

    async def no_identifiers(dataset_id: str):
        return []

    monkeypatch.setattr(dataset_mod, "get_metadata", ok_metadata)
    monkeypatch.setattr(dataset_mod, "get_statistics", ok_stats)
    monkeypatch.setattr(dataset_mod, "get_quality_statistics", ok_qc)
    monkeypatch.setattr(dataset_mod, "get_dataset_variables", ok_vars)
    monkeypatch.setattr(dataset_mod, "get_alternate_identifiers", no_identifiers)

    resp = await client.get(f"/dataset/{DATASET_ID}")
    assert resp.status_code == 200
    assert DATASET_TITLE in resp.text
    assert "42" in resp.text


async def test_without_dataset_url_drops_ipt_resource():
    identifiers = [
        "a24166fe-8c4b-4cf6-8653-646742dcf1b6",
        "https://ipt.vliz.be/eurobis/resource?r=danishbenthicmonitoring",
        "https://doi.org/10.17031/1629",
    ]
    kept = dataset_mod.visible_alternate_identifiers(
        identifiers,
        {
            "id": "ec9df3b9-3b2b-4d83-881b-27bcbcd57b95",
            "url": "http://ipt.vliz.be/eurobis/resource?r=danishbenthicmonitoring",
        },
    )
    assert kept == [
        "a24166fe-8c4b-4cf6-8653-646742dcf1b6",
        "https://doi.org/10.17031/1629",
    ]


async def test_visible_alternate_identifiers_drops_obis_page():
    dataset_id = "b91527ef-521d-4e8c-aeec-e554118a6618"
    kept = dataset_mod.visible_alternate_identifiers(
        [
            f"https://obis.org/dataset/{dataset_id}",
            f"http://www.obis.org/dataset/{dataset_id}/",
            "https://doi.org/10.17031/1629",
        ],
        {"id": dataset_id, "url": "https://ipt.example.org/resource?r=example"},
    )
    assert kept == ["https://doi.org/10.17031/1629"]


async def test_display_identifier_normalizes_dois():
    assert dataset_mod.display_identifier("10.17031/knulux") == {
        "text": "https://doi.org/10.17031/knulux",
        "href": "https://doi.org/10.17031/knulux",
    }
    assert dataset_mod.display_identifier("doi:10.25494/P6/MLPA_kelpforest.9")["href"] == (
        "https://doi.org/10.25494/P6/MLPA_kelpforest.9"
    )
    assert dataset_mod.display_identifier("https://dx.doi.org/10.14284/601")["href"] == (
        "https://doi.org/10.14284/601"
    )
    uuid = dataset_mod.display_identifier("a24166fe-8c4b-4cf6-8653-646742dcf1b6")
    assert uuid == {"text": "a24166fe-8c4b-4cf6-8653-646742dcf1b6", "href": None}


async def test_api_get_raises_on_timeout(monkeypatch):
    """api_get surfaces TimeoutException from a failing transport."""

    monkeypatch.setattr(lib, "API_TIMEOUT", httpx.Timeout(0.2))

    def timeout_handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("timed out", request=request)

    transport = httpx.MockTransport(timeout_handler)
    original_client = httpx.AsyncClient

    class PatchedAsyncClient(original_client):
        def __init__(self, *args, **kwargs):
            kwargs["transport"] = transport
            kwargs["timeout"] = lib.API_TIMEOUT
            super().__init__(*args, **kwargs)

    monkeypatch.setattr(httpx, "AsyncClient", PatchedAsyncClient)

    start = time.perf_counter()
    with pytest.raises(httpx.TimeoutException):
        await lib.api_get("https://api.obis.org/statistics?datasetid=x")
    elapsed = time.perf_counter() - start
    assert elapsed < 1.0


STAC_ASSETS = {
    "method=ensemble_scen=current_what=prediction": {"href": "https://example.org/current.tif", "title": "Ensemble - Current"},
    "what=mask": {"href": "https://example.org/mask.tif", "title": "Mask"},
    "what=thresholds": {"href": "https://example.org/thresholds.parquet", "title": "Thresholds"},
    "what=log": {"href": "https://example.org/log.json", "title": "Model details"},
    "what=experteval": {"href": "https://example.org/experteval.json", "title": "Expert evaluation"},
}


def _taxon_api(stac_assets, experteval=None):
    async def fake_api(url: str, **kwargs):
        if "api.obis.org/taxon" in url:
            return {"results": [{"scientificName": "Gadus morhua", "taxonRank": "Species", "taxonomicStatus": "accepted", "taxonID": 126436}]}
        if url.endswith("taxonid=126436.json"):
            if stac_assets is None:
                raise httpx.HTTPStatusError("forbidden", request=httpx.Request("GET", url), response=httpx.Response(403))
            return {"assets": stac_assets}
        if url.endswith("log.json"):
            return {
                "model_fit_points": [[2092]],
                "algorithms": [["maxent"], ["rf"]],
                "hab_depth": [["depthmean"]],
                "model_details": {"variables": [["thetao_max"], ["bathymetry_mean"]]},
            }
        return experteval or {"status": ["not_evaluated"]}

    return fake_api


async def test_taxon_with_models_has_data_and_models_tabs(client, monkeypatch):
    monkeypatch.setattr(taxon_mod, "api_get", _taxon_api(STAC_ASSETS))

    resp = await client.get("/taxon/126436")

    assert resp.status_code == 200
    assert 'id="models-tab"' in resp.text
    assert 'id="data-tab"' in resp.text
    assert "initTaxonTabs" in resp.text
    assert "2,092" in resp.text  # fit points from the model log
    assert "generated by an automated workflow and has not been reviewed" in resp.text
    assert 'data-review-chip' in resp.text or "reviewLevel" in resp.text
    assert "Model details" in resp.text
    assert "Mean-depth layers (benthic or demersal)" in resp.text  # depth layers from the model log
    assert 'data-variable="thetao_max"' in resp.text
    assert 'href="https://iobis.github.io/mpaeu_docs/"' in resp.text  # documentation of the model version


async def test_taxon_without_models_is_unchanged(client, monkeypatch):
    monkeypatch.setattr(taxon_mod, "api_get", _taxon_api(None))

    resp = await client.get("/taxon/126436")

    assert resp.status_code == 200
    assert "Gadus morhua" in resp.text
    assert 'id="models-tab"' not in resp.text
    assert "initTaxonTabs" not in resp.text


async def test_taxon_survives_a_failing_models_service(client, monkeypatch):
    base = _taxon_api(STAC_ASSETS)

    async def broken_stac(url: str, **kwargs):
        if url.endswith("taxonid=126436.json"):
            raise httpx.TimeoutException("upstream timeout")
        return await base(url, **kwargs)

    monkeypatch.setattr(taxon_mod, "api_get", broken_stac)

    resp = await client.get("/taxon/126436")

    assert resp.status_code == 200
    assert 'id="models-tab"' not in resp.text


async def test_models_taxon_redirects_to_the_models_tab(client):
    resp = await client.get("/models/taxon/126436", follow_redirects=False)

    assert resp.status_code in (302, 307)
    assert resp.headers["location"] == "/taxon/126436#models"


EXPERT_REVIEW = {
    "status": ["evaluated"],
    "summary": {"average_score": [1.5], "evaluators": ["Karine Gagnon", "Martina Gaglioti"]},
    "evaluations": [
        {
            "Evaluator": "Karine Gagnon",
            "1. How confident are you in your knowledge of this species\u2019 distribution?": "1 \u2013 Knowledge of distribution (Expert confidently knows the distribution)",
            "2. Do you think the distribution of species records reflects your knowledge?": "4 - Distribution of species\u2019 records are not thought to be accurate (< 40% agreement)",
            "3. To what extent do the spatial predictions align with your understanding?": "4 - Core predicted distribution has large inconsistencies (> 20% agreement)",
            "4. How well do the additional model predictions agree?": "3 - Largely disagree (< 60% agreement)",
            "5. Is it an alien or invasive species?": "1 - Native",
        },
        {
            "Evaluator": "Martina Gaglioti",
            "1. How confident are you in your knowledge of this species\u2019 distribution?": "1 \u2013 Knowledge of distribution (Expert confidently knows the distribution)",
            "2. Do you think the distribution of species records reflects your knowledge?": "2 \u2013 Distribution of species\u2019 records are robust with some discrepancies (> 60% overlap)",
            "3. To what extent do the spatial predictions align with your understanding?": "2 \u2013 Core predicted distribution is robust with some errors (> 60% overlap)",
            "4. How well do the additional model predictions agree?": "1 - Generally agree (> 80% overlap)",
            "7. Notes or comments": "A comment",
        },
    ],
}


async def test_models_tab_shows_the_review_of_each_expert(client, monkeypatch):
    monkeypatch.setattr(taxon_mod, "api_get", _taxon_api(STAC_ASSETS, EXPERT_REVIEW))

    resp = await client.get("/taxon/126436")

    assert resp.status_code == 200
    assert "2 specialists evaluated" in resp.text
    assert "Karine Gagnon" in resp.text and "Martina Gaglioti" in resp.text
    assert "Large inconsistencies" in resp.text
    assert "Some errors" in resp.text
    assert "Specialists disagree" in resp.text  # a difference of two or more points
    assert "is-disputed" in resp.text
    assert "alien" not in resp.text.lower() and "A comment" not in resp.text  # only questions 1 to 4
    assert '"reviewLevel": "expert"' in resp.text


async def test_models_tab_with_a_single_evaluator_still_renders(client, monkeypatch):
    single = {**EXPERT_REVIEW, "evaluations": EXPERT_REVIEW["evaluations"][:1]}
    single["evaluations"] = [single["evaluations"][0]]
    monkeypatch.setattr(taxon_mod, "api_get", _taxon_api(STAC_ASSETS, single))

    resp = await client.get("/taxon/126436")

    assert "One specialist evaluated" in resp.text
    assert "Specialists disagree" not in resp.text


async def test_models_tab_with_a_modeller_review(client, monkeypatch):
    review = {"status": ["modeller-evaluated"], "summary": {"annotation": "Range looks fine in the North Atlantic."}}
    monkeypatch.setattr(taxon_mod, "api_get", _taxon_api(STAC_ASSETS, review))

    resp = await client.get("/taxon/126436")

    assert "checked by the modeller" in resp.text
    assert "Range looks fine in the North Atlantic." in resp.text
    assert '"reviewLevel": "modeller"' in resp.text


async def test_models_report_page(client, monkeypatch):
    monkeypatch.setattr(models_mod, "api_get", _taxon_api(STAC_ASSETS, EXPERT_REVIEW))

    resp = await client.get("/models/taxon/126436/report?model=sdm&threshold=mtp&compare=1")

    assert resp.status_code == 200
    assert "Gadus morhua" in resp.text
    assert 'id="report-print"' in resp.text
    assert 'initModelReport("126436"' in resp.text
    assert "Model details" in resp.text and "How to cite" in resp.text
    assert "Karine Gagnon" in resp.text  # the review is part of the report
    assert "Evaluated by experts" in resp.text


async def test_models_report_is_not_found_without_models(client, monkeypatch):
    monkeypatch.setattr(models_mod, "api_get", _taxon_api(None))

    resp = await client.get("/models/taxon/126436/report")

    assert resp.status_code == 404


async def test_taxon_outside_the_first_batch_has_no_models_and_skips_the_stac(client, monkeypatch):
    monkeypatch.setattr(models_mod, "MODEL_TAXA", {1: "Another species"})
    fetched = []
    base = _taxon_api(STAC_ASSETS)

    async def fake_api(url, **kwargs):
        fetched.append(url)
        return await base(url, **kwargs)

    monkeypatch.setattr(taxon_mod, "api_get", fake_api)
    monkeypatch.setattr(models_mod, "api_get", fake_api)

    resp = await client.get("/taxon/126436")
    report = await client.get("/models/taxon/126436/report")

    assert resp.status_code == 200
    assert 'id="models-tab"' not in resp.text
    assert report.status_code == 404
    assert not any("taxonid=126436.json" in url for url in fetched)


async def test_empty_batch_allows_every_taxon_with_models(client, monkeypatch):
    monkeypatch.setattr(models_mod, "MODEL_TAXA", {})
    monkeypatch.setattr(taxon_mod, "api_get", _taxon_api(STAC_ASSETS))

    resp = await client.get("/taxon/126436")

    assert 'id="models-tab"' in resp.text
