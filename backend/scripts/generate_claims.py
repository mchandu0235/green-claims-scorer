#!/usr/bin/env python3
"""Generate a larger synthetic UK claims CSV for demo and load testing."""

import csv
import random
from pathlib import Path

OUTPUT = Path(__file__).resolve().parents[1] / "data" / "claims_large.csv"
ROW_COUNT = 200

CITIES = [
    ("London", "SE1"),
    ("London", "EC2"),
    ("London", "SW1"),
    ("London", "E1"),
    ("Manchester", "M1"),
    ("Birmingham", "B1"),
    ("Leeds", "LS1"),
    ("Glasgow", "G2"),
    ("Edinburgh", "EH1"),
    ("Bristol", "BS1"),
    ("Cardiff", "CF10"),
    ("Liverpool", "L1"),
    ("Newcastle", "NE1"),
    ("Sheffield", "S1"),
    ("Nottingham", "NG1"),
    ("Southampton", "SO14"),
    ("Brighton", "BN1"),
    ("Oxford", "OX1"),
    ("Cambridge", "CB1"),
    ("Exeter", "EX1"),
    ("Norwich", "NR1"),
    ("Plymouth", "PL1"),
    ("Belfast", "BT1"),
    ("Aberdeen", "AB10"),
]

MOTOR_ASSETS = [
    ("Petrol Car (1.6L)", "petrol", 8500, 22000, 3, 14),
    ("Petrol Car (2.0L)", "petrol", 11000, 95000, 5, 12),
    ("Diesel Van", "diesel", 14000, 160000, 4, 10),
    ("Diesel Car (1.5L)", "diesel", 9000, 78000, 6, 11),
    ("Hybrid Car (1.5L)", "hybrid", 15000, 62000, 3, 8),
    ("Electric Vehicle", "electric", 18000, 35000, 2, 5),
]

PROPERTY_ASSETS = [
    ("Gas Boiler (24kW)", None, 2500, 5500, None, None),
    ("Gas Boiler (30kW)", None, 3200, 6500, None, None),
    ("Oil-fired Boiler", None, 2800, 4800, None, None),
    ("Heat Pump", None, 4800, 9200, None, None),
    ("Office HVAC (gas)", None, 28000, 55000, None, None),
    ("Commercial Property", None, 85000, 420000, None, None),
    ("Solar Panel Array", None, 9000, 22000, None, None),
]

SETTLEMENTS = ["Repair", "Replace", "Write-off", "Rebuild"]


def pick_asset():
    if random.random() < 0.55:
        asset, fuel, low, high, age_min, age_max = random.choice(MOTOR_ASSETS)
        return {
            "asset_type": asset,
            "fuel_type": fuel,
            "repair_cost": round(random.uniform(low, high), 0),
            "vehicle_age_years": random.randint(age_min, age_max),
            "mileage": random.randint(15000, 165000),
        }
    asset, fuel, low, high, _, _ = random.choice(PROPERTY_ASSETS)
    return {
        "asset_type": asset,
        "fuel_type": "",
        "repair_cost": round(random.uniform(low, high), 0),
        "vehicle_age_years": "",
        "mileage": "",
    }


def main() -> None:
    random.seed(42)
    rows = []
    for index in range(1, ROW_COUNT + 1):
        city, outcode = random.choice(CITIES)
        asset = pick_asset()
        settlement = random.choices(
            SETTLEMENTS,
            weights=[40, 25, 25, 10],
            k=1,
        )[0]
        rows.append(
            {
                "claim_id": f"L{index:03d}",
                "asset_type": asset["asset_type"],
                "repair_cost": int(asset["repair_cost"]),
                "settlement_type": settlement,
                "location": f"{city}, {outcode}",
                "vehicle_age_years": asset["vehicle_age_years"],
                "mileage": asset["mileage"],
                "fuel_type": asset["fuel_type"] or "",
            }
        )

    with OUTPUT.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(
            handle,
            fieldnames=[
                "claim_id",
                "asset_type",
                "repair_cost",
                "settlement_type",
                "location",
                "vehicle_age_years",
                "mileage",
                "fuel_type",
            ],
        )
        writer.writeheader()
        for row in rows:
            writer.writerow(row)

    print(f"Wrote {ROW_COUNT} claims to {OUTPUT}")


if __name__ == "__main__":
    main()
