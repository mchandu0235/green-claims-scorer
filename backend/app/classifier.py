import re
from typing import Optional

from app.models import CarbonCategory

HIGH_CARBON_PATTERNS = [
    r"petrol",
    r"diesel",
    r"gas boiler",
    r"oil[- ]fired",
    r"gas\)",
    r"hvac \(gas\)",
    r"natural gas",
]

LOW_CARBON_PATTERNS = [
    r"electric vehicle",
    r"\bev\b",
    r"heat pump",
    r"solar",
    r"wind",
    r"battery storage",
]

MEDIUM_CARBON_PATTERNS = [
    r"hybrid",
    r"commercial property",
    r"rebuild",
    r"office",
]


def classify_asset_rule_based(asset_type: str) -> CarbonCategory:
    normalized = asset_type.lower().strip()

    for pattern in LOW_CARBON_PATTERNS:
        if re.search(pattern, normalized):
            return CarbonCategory.LOW

    for pattern in HIGH_CARBON_PATTERNS:
        if re.search(pattern, normalized):
            return CarbonCategory.HIGH

    for pattern in MEDIUM_CARBON_PATTERNS:
        if re.search(pattern, normalized):
            return CarbonCategory.MEDIUM

    return CarbonCategory.MEDIUM


def parse_ollama_category(text: str) -> Optional[CarbonCategory]:
    upper = text.upper()
    for category in CarbonCategory:
        if category.value in upper:
            return category
    return None
