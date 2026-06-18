from typing import Any, Optional

import httpx

from app.enrichment.postcodes_client import fetch_sample_postcode

HTTP_TIMEOUT = httpx.Timeout(6.0)


CARBON_INTENSITY_BASE = "https://api.carbonintensity.org.uk"


async def fetch_grid_intensity(postcode_area: str, cache: dict[str, Any]) -> Optional[dict[str, Any]]:
    cache_key = f"grid:{postcode_area.upper()}"
    if cache_key in cache:
        return cache[cache_key]

    sample_postcode = await fetch_sample_postcode(postcode_area, cache)
    candidate = (sample_postcode or f"{postcode_area.upper()} 1AA").replace(" ", "")

    try:
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT, trust_env=False) as client:
            response = await client.get(f"{CARBON_INTENSITY_BASE}/regional/postcode/{candidate}")
            if response.status_code == 200:
                body = response.json()
                data = body.get("data", [])
                if data:
                    intensity = data[0].get("intensity", {})
                    result = {
                        "forecast_gco2_kwh": intensity.get("forecast"),
                        "index": intensity.get("index"),
                        "region": data[0].get("region"),
                        "source": "Carbon Intensity API (regional)",
                    }
                    cache[cache_key] = result
                    return result
    except httpx.HTTPError:
        pass

    try:
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT, trust_env=False) as client:
            response = await client.get(f"{CARBON_INTENSITY_BASE}/intensity")
            response.raise_for_status()
            body = response.json()
            data = body.get("data", [])
            if data:
                intensity = data[0].get("intensity", {})
                result = {
                    "forecast_gco2_kwh": intensity.get("forecast"),
                    "index": intensity.get("index"),
                    "region": "National (GB)",
                    "source": "Carbon Intensity API (national fallback)",
                }
                cache[cache_key] = result
                return result
    except httpx.HTTPError:
        pass

    cache[cache_key] = None
    return None
