from typing import Optional


def infer_building_profile(asset_type: str) -> tuple[Optional[str], Optional[str], Optional[str]]:
    """Fallback when UK EPC API is unavailable — inferred from claim asset type."""
    normalized = asset_type.lower()

    if "gas boiler" in normalized:
        return "Main heating: boiler and radiators, mains gas (inferred)", "D", "House (inferred)"
    if "oil" in normalized:
        return "Main heating: boiler and radiators, oil (inferred)", "E", "House (inferred)"
    if "heat pump" in normalized:
        return "Main heating: air source heat pump (inferred)", "B", "House (inferred)"
    if "hvac" in normalized:
        return "Main heating: commercial gas HVAC (inferred)", "D", "Commercial (inferred)"
    if "commercial property" in normalized:
        return "Main heating: mixed commercial systems (inferred)", "D", "Commercial (inferred)"
    if "solar" in normalized:
        return "Low-carbon generation asset (inferred)", "A", "Property (inferred)"

    return None, None, None
