from typing import Optional

from app.models import CarbonCategory, ClaimInput, SettlementCo2Option

BASE_ANNUAL_CO2 = {
    "petrol": 4200,
    "diesel": 5200,
    "hybrid": 2600,
    "electric": 650,
    "gas boiler": 3500,
    "oil-fired": 4800,
    "hvac": 6100,
    "commercial property": 9800,
    "default_high": 3800,
    "default_medium": 2200,
    "default_low": 700,
}

SETTLEMENT_MULTIPLIERS = {
    "repair": 1.0,
    "replace": 0.95,
    "write-off": 0.15,
    "write off": 0.15,
    "rebuild": 0.88,
}


def _asset_co2_key(asset_type: str, fuel_type: Optional[str]) -> str:
    normalized = asset_type.lower()
    if fuel_type:
        if fuel_type in BASE_ANNUAL_CO2:
            return fuel_type
    for key in ("petrol", "diesel", "hybrid", "electric", "gas boiler", "oil-fired", "hvac", "commercial property"):
        if key in normalized:
            return key
    return "default_high"


def _annual_baseline(asset_type: str, fuel_type: Optional[str], carbon_category: CarbonCategory) -> float:
    key = _asset_co2_key(asset_type, fuel_type)
    if key.startswith("default"):
        if carbon_category == CarbonCategory.HIGH:
            return BASE_ANNUAL_CO2["default_high"]
        if carbon_category == CarbonCategory.MEDIUM:
            return BASE_ANNUAL_CO2["default_medium"]
        return BASE_ANNUAL_CO2["default_low"]
    return BASE_ANNUAL_CO2[key]


def build_settlement_co2_options(
    claim: ClaimInput,
    carbon_category: CarbonCategory,
    greener_savings_kg: float,
) -> list[SettlementCo2Option]:
    baseline = _annual_baseline(claim.asset_type, claim.fuel_type, carbon_category)
    current = claim.settlement_type.lower().strip()
    options: list[SettlementCo2Option] = []

    scenarios = [
        ("Repair", "repair", "Maintain existing asset lifecycle emissions"),
        ("Replace", "replace", "Like-for-like replacement with similar carbon profile"),
        ("Write-off (green)", "write-off", "Write-off with greener settlement alternative"),
    ]

    repair_co2 = baseline * SETTLEMENT_MULTIPLIERS["repair"]

    for label, key, description in scenarios:
        multiplier = SETTLEMENT_MULTIPLIERS[key]
        annual_co2 = round(baseline * multiplier, 1)
        avoided = round(max(repair_co2 - annual_co2, 0), 1)
        if key == "write-off" and greener_savings_kg:
            avoided = round(greener_savings_kg, 1)
            annual_co2 = round(max(repair_co2 - avoided, baseline * multiplier), 1)

        normalized_current = current.replace("_", "-")
        is_current = normalized_current == key or (key == "write-off" and normalized_current in {"write-off", "write off"})
        is_recommended = key == "write-off" and carbon_category in {CarbonCategory.HIGH, CarbonCategory.MEDIUM}

        options.append(
            SettlementCo2Option(
                settlement_type=label,
                description=description,
                annual_co2e_kg=annual_co2,
                co2_avoided_kg=avoided,
                is_current=is_current,
                is_recommended=is_recommended and not is_current,
            )
        )

    if any(option.is_current for option in options):
        return options

    for option in options:
        if option.settlement_type.lower().startswith(current.split()[0].lower()):
            option.is_current = True
    return options
