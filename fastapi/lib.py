import httpx
from fastapi import HTTPException
import urllib
import uuid
import json
import re

API_TIMEOUT = httpx.Timeout(10.0)


async def api_get(url: str, **kwargs):
    async with httpx.AsyncClient(timeout=API_TIMEOUT, follow_redirects=True) as client:
        response = await client.get(url, **kwargs)
        response.raise_for_status()
        return response.json()


def api_unavailable(error):
    """503 for a failed API request, so that an outage is not reported as a missing page.

    The API returns 200 with empty results for unknown records. Its own failures
    can surface as a 404, so any error status counts as unavailable.
    """
    print(f"API request failed: {error!r}")
    return HTTPException(
        status_code=503,
        detail="OBIS is temporarily unable to load this page. Please try again in a moment.",
        headers={"Retry-After": "60"},
    )


def is_uuid(value):
    """False for malformed ids, which the API answers with an error instead of no results."""
    try:
        uuid.UUID(value)
    except ValueError:
        return False
    return True


def process_contacts(contacts):
    if not contacts:
        return []

    unique_contacts = {}

    for contact in contacts:
        givenname = contact.get("givenname") or ""
        surname = contact.get("surname") or ""
        name = f"{givenname} {surname}".strip()
        if not name:
            name = contact.get("organization") or ""
        if not name:
            continue

        if name not in unique_contacts or (
            contact.get("organization") and
            not unique_contacts[name].get("organization")
        ):
            unique_contacts[name] = contact
            unique_contacts[name]["clean_name"] = name

    return list(unique_contacts.values())


async def get_report(report_type: str, filters: dict):
    params = urllib.parse.urlencode({"type": report_type, **filters})
    api_url = f"https://api.obis.org/reports?{params}"
    try:
        return (await api_get(api_url))["content"]
    except httpx.HTTPStatusError as e:
        if e.response.status_code != 404:
            print(e)
        return None
    except Exception as e:
        print(e)
        return None


async def get_metrics(filters: dict):
    metrics = await get_report("metrics", filters)
    if metrics is not None and isinstance(metrics.get("higher_level"), str):
        # the templates expect a list of rank names
        metrics["higher_level"] = [metrics["higher_level"]]
    return metrics


async def get_quality_statistics(filters: dict):
    params = urllib.parse.urlencode(filters)
    api_url = f"https://api.obis.org/statistics/qc?{params}"
    try:
        return await api_get(api_url)
    except Exception as e:
        print(e)


async def get_dataset_variables(filters: dict):
    params = urllib.parse.urlencode(filters)
    api_url = f"https://api.obis.org/facet?size=10&facets=measurementTypeCombination&{params}"
    try:
        result = await api_get(api_url)
        return result["results"]["measurementTypeCombination"]
    except Exception as e:
        print(e)


async def get_statistics(filters: dict):
    params = urllib.parse.urlencode(filters)
    api_url = f"https://api.obis.org/statistics?{params}"
    try:
        return await api_get(api_url)
    except Exception as e:
        print(e)


def render_jsonld(dataset, statistics=None, variables=None):
    if dataset:

        keywords = []
        if "keywords" in dataset and dataset["keywords"]:
            keywords = [k["keyword"] for k in dataset["keywords"]]

        try:
            jsonld = {
                "@context": {
                    "@vocab": "https://schema.org/"
                },
                "@type": "Dataset",
                "@id": f"https://obis.org/dataset/{dataset['id']}",
                "name": dataset.get('title'),
                "description": dataset.get('abstract'),
                "url": f"https://obis.org/dataset/{dataset['id']}",
                "sameAs": [dataset.get("url")],
                "license": dataset.get("intellectualrights"),
                "citation": dataset.get("citation"),
                "version": dataset.get("published"),
                "keywords": keywords,
                "variableMeasured": [],
                "includedInDataCatalog": {
                    "@id": "https://obis.org",
                    "@type": "DataCatalog",
                    "url": "https://obis.org"
                }
            }
            
            if (statistics and statistics.get("yearrange") and len(statistics["yearrange"]) == 2):
                jsonld["temporalCoverage"] = f"{statistics['yearrange'][0]}/{statistics['yearrange'][1]}"
            
            citation_id = dataset.get("citation_id")
            if citation_id and "10." in citation_id:
                jsonld["sameAs"].append(citation_id)
                
                regex = r'10\.\d{4,9}\/[-._;()/:a-zA-Z0-9]+'
                match = re.search(regex, citation_id)
                
                if match:
                    doi_val = match.group(0)
                    jsonld["identifier"] = {
                        "@id": f"https://doi.org/{doi_val}",
                        "@type": "PropertyValue",
                        "propertyID": "https://registry.identifiers.org/registry/doi",
                        "value": f"doi:{doi_val}",
                        "url": f"https://doi.org/{doi_val}"
                    }
                else:
                    jsonld["identifier"] = f"https://obis.org/dataset/{dataset['id']}"
            else:
                jsonld["identifier"] = f"https://obis.org/dataset/{dataset['id']}"
            
            if dataset.get("archive"):
                jsonld["distribution"] = {
                    "@type": "DataDownload",
                    "contentUrl": dataset["archive"],
                    "encodingFormat": "application/zip"
                }
            
            if variables:
                jsonld["variableMeasured"] = []
                for variable in variables:
                    parts = variable["key"].split("|")
                    variable_obj = {
                        "@type": "PropertyValue",
                        "name": parts[0],
                        "url": parts[1] if len(parts) > 1 else None,
                        "description": parts[0]
                    }
                    jsonld["variableMeasured"].append(variable_obj)
            
            extent = dataset.get("extent")
            if extent:
                regex = r'\(\((.+)\)\)'
                match = re.search(regex, extent)
                
                if match and match.group(1):
                    polygon_coords = match.group(1)
                    
                    coord_pairs = polygon_coords.split(',')
                    reversed_coords = []
                    
                    for pair in coord_pairs:
                        coords = pair.strip().split(' ')
                        if len(coords) >= 2:
                            lon, lat = float(coords[0]), float(coords[1])
                            reversed_coords.append(f"{lat} {lon}")
                    
                    reversed_polygon = ", ".join(reversed_coords)
                    
                    jsonld["spatialCoverage"] = {
                        "@type": "Place",
                        "geo": {
                            "@type": "GeoShape",
                            "polygon": reversed_polygon
                        },
                        "additionalProperty": {
                            "@type": "PropertyValue",
                            "propertyID": "http://dbpedia.org/resource/Spatial_reference_system",
                            "value": "http://www.w3.org/2003/01/geo/wgs84_pos#lat_long"
                        }
                    }
            
            institutes = dataset.get("institutes", [])
            if institutes:
                providers = []
                for institute in institutes:
                    if "oceanexpert_id" in institute:
                        provider = {
                            "@id": f"https://oceanexpert.org/institute/{institute['oceanexpert_id']}",
                            "@type": "Organization",
                            "legalName": institute.get("name"),
                            "name": institute.get("name"),
                            "url": f"https://oceanexpert.org/institute/{institute['oceanexpert_id']}"
                        }
                        providers.append(provider)
                
                if providers:
                    jsonld["provider"] = providers
                    jsonld["creator"] = providers
            
            json_str = json.dumps(jsonld, indent=4)
            return f'<script type="application/ld+json">{json_str}</script>'
            
        except Exception as error:
            pass
    
    return ""
