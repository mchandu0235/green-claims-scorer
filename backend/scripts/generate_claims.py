#!/usr/bin/env python3
"""Generate a random synthetic UK claims CSV (same schema as sample_claims.csv)."""

from __future__ import annotations

import argparse
import csv
import random
from pathlib import Path

OUTPUT = Path(__file__).resolve().parents[1] / "data" / "random_claims.csv"
DEFAULT_COUNT = 30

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
    ("Gas Boiler (24kW)", None, 2500, 5500),
    ("Gas Boiler (30kW)", None, 3200, 6500),
    ("Oil-fired Boiler", None, 2800, 4800),
    ("Heat Pump", None, 4800, 9200),
    ("Office HVAC (gas)", None, 28000, 55000),
    ("Commercial Property", None, 85000, 420000),
    ("Solar Panel Array", None, 9000, 22000),
]

SETTLEMENTS = ["Repair", "Replace", "Write-off", "Rebuild"]


def pick_asset() -> dict:
    if random.random() < 0.55:
        asset, fuel, low, high, age_min, age_max = random.choice(MOTOR_ASSETS)
        return {
            "asset_type": asset,
            "fuel_type": fuel,
            "repair_cost": int(round(random.uniform(low, high), 0)),
            "vehicle_age_years": random.randint(age_min, age_max),
            "mileage": random.randint(15000, 165000),
        }
    asset, _fuel, low, high = random.choice(PROPERTY_ASSETS)
    return {
        "asset_type": asset,
        "fuel_type": "",
        "repair_cost": int(round(random.uniform(low, high), 0)),
        "vehicle_age_years": "",
        "mileage": "",
    }


def generate_rows(count: int) -> list[dict[str, object]]:
    rows: list[dict[str, object]] = []
    for index in range(1, count + 1):
        city, outcode = random.choice(CITIES)
        asset = pick_asset()
        settlement = random.choices(SETTLEMENTS, weights=[40, 25, 25, 10], k=1)[0]
        rows.append(
            {
                "claim_id": f"R{index:03d}",
                "asset_type": asset["asset_type"],
                "repair_cost": asset["repair_cost"],
                "settlement_type": settlement,
                "location": f"{city}, {outcode}",
                "vehicle_age_years": asset["vehicle_age_years"],
                "mileage": asset["mileage"],
                "fuel_type": asset["fuel_type"],
            }
        )
    return rows


def write_csv(rows: list[dict[str, object]], output: Path) -> None:
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("w", newline="", encoding="utf-8") as handle:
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


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate random demo claims CSV")
    parser.add_argument("--count", type=int, default=DEFAULT_COUNT, help="Number of claims (default: 30)")
    parser.add_argument("--seed", type=int, default=None, help="Random seed (omit for different data each run)")
    parser.add_argument("--output", type=Path, default=OUTPUT, help="Output CSV path")
    args = parser.parse_args()

    if args.count < 1:
        raise SystemExit("count must be at least 1")

    if args.seed is not None:
        random.seed(args.seed)

    rows = generate_rows(args.count)
    write_csv(rows, args.output)
    print(f"Wrote {len(rows)} claims to {args.output}")


if __name__ == "__main__":
    main()
