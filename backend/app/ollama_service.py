import os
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
