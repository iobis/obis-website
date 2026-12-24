from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
from jinja2 import Environment, FileSystemLoader
from lib import api_get, api_unavailable, get_statistics


router = APIRouter()

templates = Environment(loader=FileSystemLoader("templates"))
shell_templates = Jinja2Templates(directory="static")

@router.get("/{country_id}", response_class=HTMLResponse)
async def country(request: Request, country_id: int):
    # country metadata

    try:
        data = await api_get(f"https://api.obis.org/country/{country_id}")
    except Exception as e:
        raise api_unavailable(e)

    if not data.get("results"):
        raise HTTPException(status_code=404, detail="Country not found")

    country = data["results"][0]

    # statistics

    statistics = await get_statistics({
        "countryid": country_id
    })

    country_block = templates.get_template("country.html").render(
        country=country,
        statistics=statistics
    )

    return shell_templates.TemplateResponse(
        request=request,
        name="portal/index.html",
        context={
            "title": country["country"],
            "content": country_block
        }
    )
