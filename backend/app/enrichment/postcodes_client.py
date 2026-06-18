from typing import Any, Optional

import httpx

POSTCODES_BASE = "https://api.postcodes.io"
HTTP_TIMEOUT = httpx.Timeout(6.0)


async def fetch_outcode_data(outcode: str, cache: dict[str, Any]) -> Optional[dict[str, Any]]:
    key = outcode.upper()
    if key in cache:
        return cache[key]

    try:
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT, trust_env=False) as client:
            response = await client.get(f"{POSTCODES_BASE}/outcodes/{key}")
            if response.status_code != 200:
                cache[key] = None
                return None
            body = response.json()
            if body.get("status") != 200:
                cache[key] = None
                return None
            result = body.get("result") or {}
            cache[key] = result
            return result
    except httpx.HTTPError:
        cache[key] = None
        return None


async def fetch_sample_postcode(outcode: str, cache: dict[str, Any]) -> Optional[str]:
    cache_key = f"sample_pc:{outcode.upper()}"
    if cache_key in cache:
        return cache[cache_key]

    try:
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT, trust_env=False) as client:
            response = await client.get(f"{POSTCODES_BASE}/postcodes/{outcode.upper()}/autocomplete")
            if response.status_code == 200:
                body = response.json()
                results = body.get("result") or []
                if results:
                    cache[cache_key] = results[0]
                    return results[0]
    except httpx.HTTPError:
        pass

    cache[cache_key] = None
    return None
