from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.templating import Jinja2Templates
from jinja2 import Environment, FileSystemLoader
import asyncio
from datetime import datetime
from lib import api_get, api_unavailable, get_metrics, get_quality_statistics, get_statistics, is_uuid, process_contacts

router = APIRouter()

templates = Environment(loader=FileSystemLoader("templates"))
shell_templates = Jinja2Templates(directory="static")

# Temporary: hide OceanExpert "group leaders" from node contact lists.
# Keep them on the OBIS Secretariat node page.
SECRETARIAT_NODE_ID = "310922b4-9d0c-4de1-92d7-9b442d34765b"
HIDDEN_NODE_CONTACT_OE_IDS = {11770, 72350}  # Ward Appeltans, Laurent Chmiel


def filter_node_contacts(contacts, node_id: str):
    if node_id == SECRETARIAT_NODE_ID:
        return contacts

    filtered = []
    for contact in contacts:
        oe_id = contact.get("oceanexpert_id")
        try:
            oe_id = int(oe_id) if oe_id is not None else None
        except (TypeError, ValueError):
            oe_id = None
        if oe_id not in HIDDEN_NODE_CONTACT_OE_IDS:
            filtered.append(contact)
    return filtered


def datetimeformat(value, format="%B %d, %Y at %H:%M"):
    if isinstance(value, str):
        value = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return value.strftime(format)


templates.filters["datetimeformat"] = datetimeformat


async def get_node(node_id: str):
    if not is_uuid(node_id):
        return None

    api_url = f"https://api.obis.org/node/{node_id}"
    try:
        response_json = await api_get(api_url)
    except Exception as e:
        raise api_unavailable(e)

    if not response_json.get("results"):
        return None

    node = response_json["results"][0]
    node["contacts"] = filter_node_contacts(node.get("contacts") or [], node_id)
    node["clean_contacts"] = process_contacts(node["contacts"])
    return node


@router.get("/{node_id}/metrics", response_class=JSONResponse)
async def node_metrics(node_id: str):
    metrics = await get_metrics({"nodeid": node_id})
    if metrics is None:
        raise HTTPException(status_code=404, detail="Metrics not found")
    return metrics


@router.get("/{node_id}/report", response_class=HTMLResponse)
async def node_report(node_id: str):

    node = await get_node(node_id)
    if node is None:
        raise HTTPException(status_code=404, detail="Node not found")

    statistics, quality_statistics = await asyncio.gather(
        get_statistics({
            "nodeid": node_id,
            "dropped": "include",
            "absence": "include"
        }),
        get_quality_statistics({
            "nodeid": node_id,
            "dropped": "include",
            "absence": "include"
        }),
    )

    html = templates.get_template("node_report.html").render(
        node=node,
        statistics=statistics,
        quality_statistics=quality_statistics,
        generated_at=datetime.utcnow()
    )

    return HTMLResponse(html)


@router.get("/{node_id}", response_class=HTMLResponse)
async def node_page(request: Request, node_id: str):

    node = await get_node(node_id)
    if node is None:
        raise HTTPException(status_code=404, detail="Node not found")

    statistics, quality_statistics = await asyncio.gather(
        get_statistics({
            "nodeid": node_id,
            "dropped": "include",
            "absence": "include"
        }),
        get_quality_statistics({
            "nodeid": node_id,
            "dropped": "include",
            "absence": "include"
        }),
    )

    block = templates.get_template("node.html").render(
        node=node,
        statistics=statistics,
        quality_statistics=quality_statistics
    )

    return shell_templates.TemplateResponse(
        request=request,
        name="portal/index.html",
        context={
            "title": node["name"],
            "content": block
        }
    )
