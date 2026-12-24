from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
from jinja2 import Environment, FileSystemLoader
import asyncio
import re
from datetime import datetime
from urllib.parse import urlsplit
from lib import (
    api_get,
    api_unavailable,
    get_statistics,
    get_quality_statistics,
    render_jsonld,
    get_dataset_variables,
    is_uuid,
    process_contacts,
)


router = APIRouter()
templates = Environment(loader=FileSystemLoader("templates"))
shell_templates = Jinja2Templates(directory="static")

def datetimeformat(value, format="%B %d, %Y at %H:%M"):
    if isinstance(value, str):
        value = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return value.strftime(format)

templates.filters["datetimeformat"] = datetimeformat


async def get_metadata(dataset_id: str):
    if not is_uuid(dataset_id):
        return None
    api_url = f"https://api.obis.org/dataset/{dataset_id}"
    try:
        response_json = await api_get(api_url)
    except Exception as e:
        raise api_unavailable(e)

    if not response_json.get("results"):
        return None

    dataset = response_json["results"][0]
    if "contacts" in dataset:
        dataset["clean_contacts"] = process_contacts(dataset["contacts"])
    return dataset


def alternate_identifiers_from_eml(eml):
    alt = (eml or {}).get("eml", {}).get("dataset", {}).get("alternateIdentifier")
    if isinstance(alt, str):
        alt = [alt]
    if not isinstance(alt, list):
        return []
    identifiers = []
    for item in alt:
        if isinstance(item, dict):
            item = item.get("#text")
        if isinstance(item, str) and item.strip():
            identifiers.append(item.strip())
    return identifiers


def same_resource_url(identifier, dataset_url):
    """True when both are the same http(s) URL, ignoring the scheme."""

    def key(value):
        if not isinstance(value, str):
            return None
        parts = urlsplit(value.strip())
        if parts.scheme not in ("http", "https") or not parts.netloc:
            return None
        return (parts.netloc.lower(), parts.path.rstrip("/"), parts.query)

    identifier_key = key(identifier)
    return identifier_key is not None and identifier_key == key(dataset_url)


def is_obis_dataset_page(identifier, dataset_id):
    if not isinstance(identifier, str) or not dataset_id:
        return False
    parts = urlsplit(identifier.strip())
    if parts.scheme not in ("http", "https"):
        return False
    host = parts.netloc.lower().removeprefix("www.")
    if host != "obis.org":
        return False
    return parts.path.rstrip("/").lower() == f"/dataset/{dataset_id}".lower()


def is_gbif_dataset_identifier(identifier, gbif_uuid):
    """True for the dataset's GBIF UUID, bare or as a gbif.org dataset page URL."""
    if not isinstance(identifier, str) or not isinstance(gbif_uuid, str) or not gbif_uuid:
        return False
    value = identifier.strip()
    if value.lower() == gbif_uuid.lower():
        return True
    parts = urlsplit(value)
    if parts.scheme not in ("http", "https"):
        return False
    host = parts.netloc.lower().removeprefix("www.")
    if host != "gbif.org":
        return False
    return parts.path.rstrip("/").lower() == f"/dataset/{gbif_uuid}".lower()


def visible_alternate_identifiers(identifiers, dataset):
    dataset_url = dataset.get("url")
    dataset_id = dataset.get("id")
    gbif_uuid = dataset.get("gbif_uuid")
    return [
        identifier for identifier in identifiers
        if not same_resource_url(identifier, dataset_url)
        and not is_obis_dataset_page(identifier, dataset_id)
        and not is_gbif_dataset_identifier(identifier, gbif_uuid)
    ]


DOI_RE = re.compile(
    r"^(?:doi:|https?://(?:dx\.)?doi\.org/)?"
    r"(10\.\d{4,9}/[-._;()/:A-Za-z0-9]+)$",
    re.IGNORECASE,
)


def display_identifier(identifier):
    """Link DOIs to the doi.org resolver. Other URLs stay as they are."""
    match = DOI_RE.match(identifier.strip())
    if match:
        url = f"https://doi.org/{match.group(1)}"
        return {"text": url, "href": url}
    if identifier.startswith(("http://", "https://")):
        return {"text": identifier, "href": identifier}
    return {"text": identifier, "href": None}


async def get_alternate_identifiers(dataset_id: str):
    api_url = f"https://api.obis.org/dataset/{dataset_id}/eml.json"
    try:
        eml = await api_get(api_url)
    except Exception as e:
        print(e)
        return []
    return alternate_identifiers_from_eml(eml)


async def get_blacklist(dataset_id: str):
    if not is_uuid(dataset_id):
        return None
    api_url = f"https://api.obis.org/dataset/blacklist/{dataset_id}"
    try:
        print(api_url)
        results = (await api_get(api_url))["results"]
        if len(results) > 0:
            return results[0]
        else:
            return None
    except Exception as e:
        print(e)
        return None


def has_occurrences(dataset, statistics):
    """True when the dataset page has occurrences to show."""
    submitted = (dataset.get("statistics") or {}).get("Occurrence")
    accepted = (statistics or {}).get("records")
    return bool(submitted or accepted)


async def get_occurrence_summaries(dataset_id: str):
    """Statistics, quality statistics and variables, fetched in parallel."""
    return await asyncio.gather(
        get_statistics({
            "datasetid": dataset_id
        }),
        get_quality_statistics({
            "datasetid": dataset_id,
            "dropped": "include",
            "absence": "include"
        }),
        get_dataset_variables({
            "datasetid": dataset_id,
            "dropped": "include",
            "absence": "include",
            "event": "include"
        }),
    )


@router.get("/{dataset_id}", response_class=HTMLResponse)
async def dataset_page(request: Request, dataset_id: str):

    # dataset metadata

    dataset = await get_metadata(dataset_id)

    if dataset is None:

        blacklist = await get_blacklist(dataset_id)

        dataset_block = templates.get_template("dataset_404.html").render(
            dataset_id=dataset_id,
            blacklist=blacklist
        )

        return shell_templates.TemplateResponse(
            request=request,
            name="portal/index.html",
            context={
                "title": "Dataset not found",
                "content": dataset_block
            }
        )

    # Only the API can tell that a dataset is metadata only. Do not derive it from
    # missing occurrences, that can also be an event dataset or a failed load.

    metadata_only = dataset.get("metadata_only") is True

    if metadata_only:
        statistics = quality_statistics = variables = None
        alternate_identifiers = await get_alternate_identifiers(dataset_id)
    else:
        (statistics, quality_statistics, variables), alternate_identifiers = await asyncio.gather(
            get_occurrence_summaries(dataset_id),
            get_alternate_identifiers(dataset_id),
        )

    alternate_identifiers = [
        display_identifier(identifier)
        for identifier in visible_alternate_identifiers(alternate_identifiers, dataset)
    ]

    # jsonld

    jsonld = render_jsonld(dataset, statistics=statistics, variables=variables)

    # render

    dataset_block = templates.get_template("dataset.html").render(
        dataset=dataset,
        metadata_only=metadata_only,
        has_occurrences=not metadata_only and has_occurrences(dataset, statistics),
        statistics=statistics,
        quality_statistics=quality_statistics,
        jsonld=jsonld,
        alternate_identifiers=alternate_identifiers
    )

    return shell_templates.TemplateResponse(
        request=request,
        name="portal/index.html",
        context={
            "title": dataset["title"],
            "content": dataset_block
        }
    )
