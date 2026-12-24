from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
from jinja2 import Environment, FileSystemLoader
from lib import api_get, api_unavailable, get_statistics

router = APIRouter()

templates = Environment(loader=FileSystemLoader("templates"))
shell_templates = Jinja2Templates(directory="static")


@router.get("/{organization_id}", response_class=HTMLResponse)
async def organization_page(request: Request, organization_id: int):

    api_url = f"https://api.obis.org/institute/{organization_id}"
    try:
        response_json = await api_get(api_url)
    except Exception as e:
        raise api_unavailable(e)

    if not response_json.get("results"):
        raise HTTPException(status_code=404, detail="Organization not found")

    organization = response_json["results"][0]

    statistics = await get_statistics({
        "instituteid": organization_id
    })

    block = templates.get_template("organization.html").render(
        organization=organization,
        statistics=statistics        
    )

    return shell_templates.TemplateResponse(
        request=request,
        name="portal/index.html",
        context={
            "title": organization["name"],
            "content": block
        }
    )
