"""Destination validation via OpenStreetMap Nominatim.

Frontend calls this before sending an itinerary request so we can reject
obvious typos / invented places with a friendly message.
"""

import json
import logging
import urllib.parse
import urllib.request

from fastapi import APIRouter, HTTPException, status

from ..schemas import GeocodeResult

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/geocode", tags=["geocode"])

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
USER_AGENT = "voyage-travel-planner/0.1 (https://example.com)"


@router.get("", response_model=GeocodeResult)
def geocode(q: str) -> GeocodeResult:
    query = (q or "").strip()
    if not query:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Query is required."
        )
    if len(query) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Destination is too short — please type at least 2 characters.",
        )

    params = {
        "q": query,
        "format": "json",
        "limit": "1",
        "addressdetails": "1",
    }
    url = f"{NOMINATIM_URL}?{urllib.parse.urlencode(params)}"
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})

    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            raw = resp.read()
        results = json.loads(raw)
    except Exception as e:
        logger.exception("Nominatim lookup failed")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Place lookup is temporarily unavailable: {e}",
        ) from e

    if not isinstance(results, list) or not results:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"We couldn't find a place called \"{query}\". Please check the spelling.",
        )

    top = results[0]
    try:
        display_name = top.get("display_name", query)
        lat = float(top["lat"])
        lon = float(top["lon"])
    except (KeyError, ValueError, TypeError) as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The place lookup returned an unexpected response.",
        ) from e

    address = top.get("address") or {}
    country = address.get("country")
    # nominatim's "name" is the primary short name; fall back to first part of display_name
    short_name = top.get("name") or display_name.split(",")[0].strip()

    return GeocodeResult(
        name=short_name,
        display_name=display_name,
        lat=lat,
        lon=lon,
        country=country,
        type=top.get("type"),
    )
