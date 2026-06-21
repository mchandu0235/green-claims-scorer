from typing import Optional

from app.models import CarbonCategory, ScoreFactor
from app.motor import motor_score_adjustment

# Hackathon ranges: HIGH 10-30, MEDIUM 40-45, LOW 70-100
CATEGORY_BASE = {
    CarbonCategory.HIGH: 22,
    CarbonCategory.MEDIUM: 42,
    CarbonCategory.LOW: 85,
}

SETTLEMENT_ADJUSTMENTS = {
    "repair": -8,
    "replace": -2,
    "write-off": 6,
    "write off": 6,
    "rebuild": -4,
}

VALUE_LEVERAGE_THRESHOLD = 15000


def _fmt_delta(value: int) -> str:
    if value > 0:
        return f"+{value} pts"
    if value < 0:
        return f"−{abs(value)} pts"
    return "0 pts"


def settlement_adjustment(settlement_type: str) -> int:
    return SETTLEMENT_ADJUSTMENTS.get(settlement_type.lower().strip(), 0)


def value_adjustment(repair_cost: float) -> int:
    if repair_cost >= 100000:
        return -5
    if repair_cost >= VALUE_LEVERAGE_THRESHOLD:
        return -3
    if repair_cost >= 5000:
        return 0
    return 2


def compute_sustainability_leverage(
    carbon_category: CarbonCategory,
    repair_cost: float,
    settlement_type: str,
) -> int:
    carbon_weight = {"HIGH": 1.0, "MEDIUM": 0.65, "LOW": 0.25}[carbon_category.value]
    settlement_weight = {
        "repair": 0.5,
        "replace": 0.75,
        "write-off": 1.0,
        "write off": 1.0,
        "rebuild": 0.85,
    }.get(settlement_type.lower().strip(), 0.6)
    value_weight = min(repair_cost / 100000, 1.0)
    leverage = carbon_weight * 55 + settlement_weight * 25 + value_weight * 20
    return max(0, min(100, round(leverage)))


def compute_green_score(
    carbon_category: CarbonCategory,
    settlement_type: str,
    repair_cost: float,
    asset_type: str,
    fuel_type: Optional[str],
    vehicle_age_years: Optional[int],
    mileage: Optional[int],
) -> int:
    score = CATEGORY_BASE[carbon_category]
    score += settlement_adjustment(settlement_type)
    score += value_adjustment(repair_cost)
    motor_adj, _ = motor_score_adjustment(asset_type, fuel_type, vehicle_age_years, mileage)
    score += motor_adj
    return max(0, min(100, score))


def build_score_factors(
    carbon_category: CarbonCategory,
    settlement_type: str,
    repair_cost: float,
    asset_type: str,
    fuel_type: Optional[str],
    vehicle_age_years: Optional[int],
    mileage: Optional[int],
    green_score: int,
) -> list[ScoreFactor]:
    settle_adj = settlement_adjustment(settlement_type)
    value_adj = value_adjustment(repair_cost)
    motor_adj, motor_factors = motor_score_adjustment(
        asset_type, fuel_type, vehicle_age_years, mileage
    )

    settle_detail = (
        "write-off opens the largest greener substitution opportunity"
        if settlement_type.lower() in {"write-off", "write off"}
        else "repair keeps existing emissions profile; replace/write-off weighted higher"
    )

    factors: list[ScoreFactor] = [
        ScoreFactor(
            factor="Asset carbon intensity",
            impact=(
                f"Base {CATEGORY_BASE[carbon_category]}/100 for {carbon_category.value} carbon asset "
                f"({asset_type}) — lower scores mean worse sustainability"
            ),
        ),
        ScoreFactor(
            factor="Settlement pathway",
            impact=f"{_fmt_delta(settle_adj)}: {settlement_type} — {settle_detail}",
        ),
    ]

    if repair_cost >= VALUE_LEVERAGE_THRESHOLD:
        factors.append(
            ScoreFactor(
                factor="Claim value leverage",
                impact=(
                    f"{_fmt_delta(value_adj)}: £{repair_cost:,.0f} claim value increases "
                    "sustainability intervention priority"
                ),
            )
        )
    elif motor_factors:
        label, detail = motor_factors[0]
        factors.append(ScoreFactor(factor=label, impact=detail))
    else:
        factors.append(
            ScoreFactor(
                factor="Portfolio score",
                impact=f"Final green score {green_score}/100 after settlement and value adjustments",
            )
        )

    if len(factors) < 3:
        if repair_cost >= VALUE_LEVERAGE_THRESHOLD and motor_factors:
            label, detail = motor_factors[0]
            factors.append(ScoreFactor(factor=label, impact=detail))
        elif value_adj != 0 and repair_cost < VALUE_LEVERAGE_THRESHOLD:
            factors.append(
                ScoreFactor(
                    factor="Claim value leverage",
                    impact=f"{_fmt_delta(value_adj)}: £{repair_cost:,.0f} claim value band applied",
                )
            )
        else:
            for label, detail in motor_factors:
                if len(factors) >= 3:
                    break
                if not any(f.factor == label for f in factors):
                    factors.append(ScoreFactor(factor=label, impact=detail))

    if len(factors) < 3 and motor_adj != 0:
        factors.append(
            ScoreFactor(
                factor="Motor profile total",
                impact=f"{_fmt_delta(motor_adj)}: combined fuel, age, and mileage adjustments",
            )
        )

    return factors[:3]
