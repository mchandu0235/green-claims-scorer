import os
import re
from typing import Optional, Tuple

import httpx

from app.classifier import classify_asset_rule_based, parse_ollama_category
from app.models import CarbonCategory

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2")


async def check_ollama_available() -> bool:
    try:
        async with httpx.AsyncClient(timeout=2.0) as client:
            response = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            return response.status_code == 200
    except httpx.HTTPError:
        return False


async def classify_with_ollama(asset_type: str, settlement_type: str) -> Tuple[Optional[CarbonCategory], str]:
    prompt = (
        "You classify insurance claim assets for carbon intensity.\n"
        "Reply with exactly one word: HIGH, MEDIUM, or LOW.\n\n"
        f"Asset type: {asset_type}\n"
        f"Settlement type: {settlement_type}\n"
        "Carbon category:"
    )

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{OLLAMA_BASE_URL}/api/generate",
                json={
                    "model": OLLAMA_MODEL,
                    "prompt": prompt,
                    "stream": False,
                    "options": {"temperature": 0.1},
                },
            )
            response.raise_for_status()
            body = response.json()
            category = parse_ollama_category(body.get("response", ""))
            if category:
                return category, "ollama"
    except httpx.HTTPError:
        pass

    return None, "rules"


def parse_ollama_score(text: str) -> Optional[int]:
    for match in re.finditer(r"\b(\d{1,3})\b", text):
        value = int(match.group(1))
        if 0 <= value <= 100:
            return value
    return None


async def score_with_ollama(
    asset_type: str,
    settlement_type: str,
    repair_cost: float,
    carbon_category: CarbonCategory,
    fuel_type: Optional[str] = None,
    vehicle_age_years: Optional[int] = None,
    mileage: Optional[int] = None,
) -> Optional[int]:
    motor_details = ""
    if fuel_type or vehicle_age_years is not None or mileage is not None:
        motor_details = (
            f"\nFuel type: {fuel_type or 'unknown'}"
            f"\nVehicle age (years): {vehicle_age_years if vehicle_age_years is not None else 'unknown'}"
            f"\nMileage: {mileage if mileage is not None else 'unknown'}"
        )

    prompt = (
        "You score insurance claims for sustainability (green score).\n"
        "Reply with exactly one integer from 0 to 100.\n"
        "Lower score = worse sustainability / higher carbon concern.\n"
        "Higher score = better sustainability profile.\n\n"
        f"Carbon category: {carbon_category.value}\n"
        f"Asset type: {asset_type}\n"
        f"Settlement type: {settlement_type}\n"
        f"Repair cost (£): {repair_cost:,.0f}"
        f"{motor_details}\n"
        "Green score:"
    )

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{OLLAMA_BASE_URL}/api/generate",
                json={
                    "model": OLLAMA_MODEL,
                    "prompt": prompt,
                    "stream": False,
                    "options": {"temperature": 0.1},
                },
            )
            response.raise_for_status()
            body = response.json()
            return parse_ollama_score(body.get("response", ""))
    except httpx.HTTPError:
        return None


async def classify_asset(
    asset_type: str,
    settlement_type: str,
    *,
    use_ollama: bool,
) -> Tuple[CarbonCategory, str]:
    if use_ollama:
        category, source = await classify_with_ollama(asset_type, settlement_type)
        if category:
            return category, source

    return classify_asset_rule_based(asset_type), "rules"
