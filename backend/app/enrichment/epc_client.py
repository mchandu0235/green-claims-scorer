import os
from typing import Any, Optional

import httpx

EPC_BASE = "https://epc.opendatacommunities.org/api/v1/domestic/search"
HTTP_TIMEOUT = httpx.Timeout(6.0)


def epc_credentials_configured() -> bool:
    return bool(os.getenv("EPC_API_EMAIL") and os.getenv("EPC_API_KEY"))


async def fetch_epc_by_postcode(postcode_area: str, cache: dict[str, Any]) -> Optional[dict[str, Any]]:
    if not epc_credentials_configured():
        return None

    cache_key = f"epc:{postcode_area.upper()}"
    if cache_key in cache:
        return cache[cache_key]

    email = os.getenv("EPC_API_EMAIL", "")
    api_key = os.getenv("EPC_API_KEY", "")
    search_postcode = f"{postcode_area.upper()} 1AA"

    try:
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT, trust_env=False) as client:
            response = await client.get(
                EPC_BASE,
                params={"postcode": search_postcode, "size": 3},
                auth=(email, api_key),
                headers={"Accept": "application/json"},
            )
            if response.status_code != 200:
                cache[cache_key] = None
                return None
            rows = response.json().get("rows", [])
            if not rows:
                cache[cache_key] = None
                return None
            top = rows[0]
            result = {
                "main_heating": top.get("mainheatdescription") or top.get("mainheatcontroldescription"),
                "energy_rating": top.get("currentenergyrating"),
                "property_type": top.get("propertytype"),
                "postcode": top.get("postcode"),
                "source": "EPC Open Data Communities",
            }
            cache[cache_key] = result
            return result
    except httpx.HTTPError:
        cache[cache_key] = None
        return None
