"""API failures give 503. Only a record that the API does not know gives 404."""

import httpx
import pytest
from fastapi import FastAPI
from httpx import ASGITransport

import area
import country
import dataset
import export
import node
import occurrence
import organization
import taxon

UUID = "8f1c0b5e-2f0c-4f0e-9a53-0d6a3c1b7e42"
ROUTES = {
    "area": (area, "1"),
    "country": (country, "1"),
    "node": (node, UUID),
    "occurrence": (occurrence, "some-occurrence"),
    "organization": (organization, "1"),
    "taxon": (taxon, "127160"),
}
REQUEST = httpx.Request("GET", "https://api.obis.org/")


def status_error(status):
    return httpx.HTTPStatusError("error", request=REQUEST, response=httpx.Response(status, request=REQUEST))


async def get(monkeypatch, module, prefix, record_id, result):
    async def fake_api_get(url, **kwargs):
        if isinstance(result, Exception):
            raise result
        return result

    monkeypatch.setattr(module, "api_get", fake_api_get)
    app = FastAPI()
    app.include_router(module.router, prefix=f"/{prefix}")
    async with httpx.AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        return await client.get(f"/{prefix}/{record_id}")


@pytest.mark.parametrize("error", [httpx.ReadTimeout("timeout"), status_error(502), status_error(404)])
@pytest.mark.parametrize("name", [*ROUTES, "dataset"])
async def test_api_failure_is_503(monkeypatch, name, error):
    module, record_id = ROUTES.get(name, (dataset, UUID))
    response = await get(monkeypatch, module, name, record_id, error)
    assert response.status_code == 503
    assert response.headers["retry-after"] == "60"


@pytest.mark.parametrize("name", ROUTES)
async def test_unknown_record_is_404(monkeypatch, name):
    module, record_id = ROUTES[name]
    response = await get(monkeypatch, module, name, record_id, {"total": 0, "results": []})
    assert response.status_code == 404


async def test_unknown_dataset_shows_not_found_page(monkeypatch):
    response = await get(monkeypatch, dataset, "dataset", UUID, {"total": 0, "results": []})
    assert "Dataset not found" in response.text


@pytest.mark.parametrize("error,status", [(status_error(404), 404), (status_error(500), 503), (httpx.ReadTimeout("timeout"), 503)])
async def test_export(monkeypatch, error, status):
    response = await get(monkeypatch, export, "export", "abc", error)
    assert response.status_code == status


@pytest.mark.parametrize("module,prefix", [(node, "node"), (dataset, "dataset")])
async def test_malformed_id_does_not_reach_the_api(monkeypatch, module, prefix):
    response = await get(monkeypatch, module, prefix, "not-a-uuid", AssertionError("API was called"))
    assert response.status_code == (404 if prefix == "node" else 200)
