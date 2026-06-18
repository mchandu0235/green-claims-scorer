import re
from typing import Optional

MOTOR_KEYWORDS = ("car", "van", "vehicle", "hybrid", "motor")


def is_motor_claim(asset_type: str) -> bool:
    normalized = asset_type.lower()
    return any(keyword in normalized for keyword in MOTOR_KEYWORDS)


def infer_fuel_type(asset_type: str, fuel_type: Optional[str]) -> Optional[str]:
    if fuel_type:
        return fuel_type.lower().strip()

    normalized = asset_type.lower()
    if "electric" in normalized or " ev" in normalized:
        return "electric"
    if "diesel" in normalized:
        return "diesel"
    if "petrol" in normalized:
        return "petrol"
    if "hybrid" in normalized:
        return "hybrid"
    return None


def motor_score_adjustment(
    asset_type: str,
    fuel_type: Optional[str],
    vehicle_age_years: Optional[int],
    mileage: Optional[int],
) -> tuple[int, list[tuple[str, str]]]:
    if not is_motor_claim(asset_type):
        return 0, []

    resolved_fuel = infer_fuel_type(asset_type, fuel_type)
    adjustment = 0
    factors: list[tuple[str, str]] = []

    if resolved_fuel in {"petrol", "diesel"}:
        adjustment -= 4
        factors.append(("Fuel type", f"{resolved_fuel.title()} engine increases tailpipe emissions profile"))
    elif resolved_fuel == "hybrid":
        adjustment -= 2
        factors.append(("Fuel type", "Hybrid reduces but does not eliminate combustion emissions"))
    elif resolved_fuel == "electric":
        adjustment += 4
        factors.append(("Fuel type", "Electric drivetrain lowers operational carbon intensity"))

    if vehicle_age_years is not None:
        if vehicle_age_years >= 12:
            adjustment -= 5
            factors.append(("Vehicle age", f"{vehicle_age_years} years old — higher maintenance emissions and inefficiency"))
        elif vehicle_age_years >= 8:
            adjustment -= 3
            factors.append(("Vehicle age", f"{vehicle_age_years} years old — aging fleet factor applied"))
        elif vehicle_age_years <= 3:
            adjustment += 1
            factors.append(("Vehicle age", f"{vehicle_age_years} years old — relatively new asset"))

    if mileage is not None:
        if mileage >= 120000:
            adjustment -= 5
            factors.append(("Mileage", f"{mileage:,} miles — heavy use increases lifetime emissions"))
        elif mileage >= 70000:
            adjustment -= 3
            factors.append(("Mileage", f"{mileage:,} miles — above-average mileage penalty"))
        elif mileage <= 30000:
            adjustment += 1
            factors.append(("Mileage", f"{mileage:,} miles — lower mileage reduces exposure"))

    return adjustment, factors[:3]
