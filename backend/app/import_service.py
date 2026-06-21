"""Fetch and parse claims JSON from an external REST URL."""

from __future__ import annotations

from typing import Any, Optional
from urllib.parse import urlparse

import httpx

from app.models import ClaimInput

HTTP_TIMEOUT = 15.0
ALLOWED_SCHEMES = {"http", "https"}


def _normalize_claim_dict(raw: dict[str, Any]) -> dict[str, Any]:
    key_map = {
        "claim id": "claim_id",
        "claimid": "claim_id",
        "asset type": "asset_type",
        "assettype": "asset_type",
        "repair cost": "repair_cost",
        "repair_cost_gbp": "repair_cost",
        "est._value_ (£)": "repair_cost",
        "settlement type": "settlement_type",
        "settlement": "settlement_type",
        "vehicle_age": "vehicle_age_years",
        "fuel": "fuel_type",
    }
    normalized: dict[str, Any] = {}
    for key, value in raw.items():
        clean_key = key.strip().lower().replace(" ", "_")
        clean_key = key_map.get(key.strip().lower(), key_map.get(clean_key, clean_key))
        if value == "" or value is None:
            normalized[clean_key] = None
        else:
            normalized[clean_key] = value
    return normalized


def parse_claims_payload(payload: Any) -> list[ClaimInput]:
    if isinstance(payload, list):
        items = payload
    elif isinstance(payload, dict):
        for key in ("claims", "data", "results", "items", "records"):
            if key in payload and isinstance(payload[key], list):
                items = payload[key]
                break
        else:
            if "claim_id" in payload or "asset_type" in payload:
                items = [payload]
            else:
                raise ValueError("JSON object must contain a claims array or claim fields")
    else:
        raise ValueError("Response must be a JSON array or object")

    if not items:
        raise ValueError("No claims found in response")

    claims: list[ClaimInput] = []
    for item in items:
        if not isinstance(item, dict):
            raise ValueError("Each claim must be a JSON object")
        normalized = _normalize_claim_dict(item)
        if "repair_cost" in normalized and isinstance(normalized["repair_cost"], str):
            normalized["repair_cost"] = float(
                normalized["repair_cost"].replace(",", "").replace("£", "").strip()
            )
        for int_field in ("vehicle_age_years", "mileage"):
            if int_field in normalized and normalized[int_field] is not None:
                normalized[int_field] = int(float(normalized[int_field]))
        claims.append(ClaimInput(**normalized))
    return claims


def _build_headers(api_token: Optional[str]) -> dict[str, str]:
    headers = {"Accept": "application/json"}
    if api_token:
        token = api_token.strip()
        headers["Authorization"] = token if token.lower().startswith("bearer ") else f"Bearer {token}"
    return headers


async def fetch_claims_from_url(url: str, api_token: Optional[str] = None) -> list[ClaimInput]:
    parsed = urlparse(url.strip())
    if parsed.scheme not in ALLOWED_SCHEMES or not parsed.netloc:
        raise ValueError("URL must start with http:// or https://")

    try:
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT, follow_redirects=True) as client:
            response = await client.get(url.strip(), headers=_build_headers(api_token))
            response.raise_for_status()
            payload = response.json()
    except httpx.HTTPStatusError as exc:
        raise ValueError(f"Remote API returned HTTP {exc.response.status_code}") from exc
    except httpx.RequestError as exc:
        raise ValueError(f"Could not reach URL: {exc}") from exc
    except ValueError as exc:
        raise ValueError(f"Remote API did not return valid JSON: {exc}") from exc

    try:
        return parse_claims_payload(payload)
    except (ValueError, TypeError) as exc:
        raise ValueError(str(exc)) from exc
