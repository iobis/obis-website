"""What the dataset page shows for datasets with and without occurrences."""
from html.parser import HTMLParser
from unittest.mock import AsyncMock

import httpx
import pytest
from fastapi import FastAPI

import dataset as dataset_mod

DATASET_ID = "test-dataset-id"
CHARTS = ['id="m"', 'id="by-year"', 'id="sunburst"', 'id="taxa"']
CHART_SCRIPTS = ["renderMap(", '/metrics")', "renderSunburst(", "renderTaxonTable("]
OCCURRENCE_PARTS = ["total submitted occurrences", 'id="quality"', 'id="quality-tab"', "Open in mapper"]
LABEL = ">Metadata only</span>"
VOID_TAGS = {"br", "hr", "img", "input", "link", "meta"}


class _BalanceChecker(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack = []

    def handle_starttag(self, tag, attrs):
        if tag not in VOID_TAGS:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        assert self.stack and self.stack[-1] == tag, f"unexpected </{tag}> in {self.stack}"
        self.stack.pop()


def _dataset(occurrences=0, **fields):
    return {
        "id": DATASET_ID,
        "title": "Test dataset",
        "abstract": "An abstract",
        "citation": "A citation",
        "gbif_uuid": "gbif-id",
        "nodes": [],
        "contacts": [],
        "statistics": {"Occurrence": occurrences},
        "metadata_only": False,
        **fields,
    }


async def _get_page(monkeypatch, dataset, records=0):
    calls = {
        "get_metadata": AsyncMock(return_value=dataset),
        "get_statistics": AsyncMock(return_value={"records": records}),
        "get_quality_statistics": AsyncMock(return_value={"fields": {}, "flags": {}}),
        "get_dataset_variables": AsyncMock(return_value=[]),
        "get_alternate_identifiers": AsyncMock(return_value=[]),
        "get_insights": AsyncMock(return_value=None),
    }
    for name, mock in calls.items():
        monkeypatch.setattr(dataset_mod, name, mock)
    app = FastAPI()
    app.include_router(dataset_mod.router, prefix="/dataset")
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get(f"/dataset/{DATASET_ID}")
    assert response.status_code == 200
    return response.text, calls


async def test_metadata_only_dataset_is_labelled_and_has_no_empty_sections(monkeypatch):
    page, calls = await _get_page(monkeypatch, _dataset(metadata_only=True))

    assert LABEL in page
    assert "published as metadata only" in page
    for part in CHARTS + CHART_SCRIPTS + OCCURRENCE_PARTS + ['id="myTab"']:
        assert part not in page
    for part in ["An abstract", "A citation", "https://www.gbif.org/dataset/gbif-id"]:
        assert part in page
    for name in ("get_statistics", "get_quality_statistics", "get_dataset_variables", "get_insights"):
        calls[name].assert_not_called()


@pytest.mark.parametrize(
    "fields",
    [
        pytest.param({"core": "event"}, id="event-core"),
        pytest.param({"core": "taxon"}, id="checklist"),
        pytest.param({"core": None, "archive": None}, id="no-files-known"),
        pytest.param({"statistics": None}, id="no-statistics"),
        pytest.param({"metadata_only": None}, id="field-missing"),
    ],
)
async def test_dataset_without_occurrences_is_not_labelled(monkeypatch, fields):
    page, _ = await _get_page(monkeypatch, _dataset(**fields))

    assert LABEL not in page
    assert "published as metadata only" not in page
    for part in CHARTS + CHART_SCRIPTS + OCCURRENCE_PARTS:
        assert part not in page


@pytest.mark.parametrize(
    "dataset, records",
    [(_dataset(occurrences=100), 100), (_dataset(occurrences=100), 0), (_dataset(), 100)],
    ids=["normal", "all-dropped", "outdated-statistics"],
)
async def test_dataset_with_occurrences_shows_everything(monkeypatch, dataset, records):
    page, _ = await _get_page(monkeypatch, dataset, records)

    assert LABEL not in page
    for part in CHARTS + CHART_SCRIPTS + OCCURRENCE_PARTS:
        assert part in page


async def test_measurement_tab_stays_without_occurrences(monkeypatch):
    statistics = {"Occurrence": 0, "MeasurementOrFact": 5}
    page, _ = await _get_page(monkeypatch, _dataset(core="event", statistics=statistics))

    assert 'id="mof-tab"' in page
    assert 'renderMeasurementTypes("mofs"' in page


@pytest.mark.parametrize(
    "dataset", [_dataset(metadata_only=True), _dataset(core="event"), _dataset(occurrences=100)]
)
async def test_html_tags_are_balanced(monkeypatch, dataset):
    page, _ = await _get_page(monkeypatch, dataset)
    checker = _BalanceChecker()
    checker.feed(page[page.index('<div class="tab-content"'):page.rindex("<script>")])
    print(checker.stack)
    assert checker.stack == []
