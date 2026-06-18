from typing import Optional, Tuple

# UK BEIS/GHG conversion factors (2024-style illustrative kg CO2e per year per asset class)
GHG_ANNUAL_KG = {
    "petrol_car": 4200,
    "diesel_car": 4800,
    "diesel_van": 5200,
    "hybrid_car": 2600,
    "electric_car": 650,
    "gas_boiler": 3500,
    "oil_boiler": 4800,
    "heat_pump": 900,
    "gas_hvac": 6100,
    "commercial_property": 9800,
    "solar": 200,
    "default": 3000,
}

GHG_SOURCE = "UK BEIS/GHG Conversion Factors (embedded lookup)"


def lookup_ghg_factor_kg(asset_type: str, fuel_type: Optional[str] = None) -> Tuple[float, str]:
    normalized = asset_type.lower()
    fuel = (fuel_type or "").lower()

    if "diesel" in normalized or fuel == "diesel":
        key = "diesel_van" if "van" in normalized else "diesel_car"
    elif "petrol" in normalized or fuel == "petrol":
        key = "petrol_car"
    elif "hybrid" in normalized or fuel == "hybrid":
        key = "hybrid_car"
    elif "electric" in normalized or fuel == "electric":
        key = "electric_car"
    elif "gas boiler" in normalized:
        key = "gas_boiler"
    elif "oil" in normalized:
        key = "oil_boiler"
    elif "heat pump" in normalized:
        key = "heat_pump"
    elif "hvac" in normalized:
        key = "gas_hvac"
    elif "commercial property" in normalized:
        key = "commercial_property"
    elif "solar" in normalized:
        key = "solar"
    else:
        key = "default"

    return float(GHG_ANNUAL_KG[key]), key.replace("_", " ")
