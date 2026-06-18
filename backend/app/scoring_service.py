import asyncio
from typing import Any

from app.alternatives import suggest_alternatives
from app.co2_estimates import build_settlement_co2_options
from app.enrichment.service import enrich_claim, external_sources_status
from app.geo import build_heatmap, extract_postcode_area
from app.models import ClaimInput, PortfolioSummary, ScoreResponse, ScoredClaim, ScoreFactor
from app.motor import is_motor_claim
from app.ollama_service import check_ollama_available, classify_asset
from app.scoring import build_score_factors, compute_green_score, compute_sustainability_leverage

TARGETED_CATEGORY = "Motor & heating claims (petrol/diesel vehicles, gas/oil boilers, gas HVAC)"


def _append_external_factor(score_factors: list[ScoreFactor], enrichment) -> list[ScoreFactor]:
    if not enrichment:
        return score_factors

    factors = list(score_factors)
    if enrichment.grid_carbon_gco2_kwh is not None:
        factors.append(
            ScoreFactor(
                factor="Regional grid carbon",
                impact=(
                    f"{enrichment.grid_region}: {enrichment.grid_carbon_gco2_kwh:.0f} gCO₂/kWh "
                    f"({enrichment.grid_carbon_index or 'n/a'}) from Carbon Intensity API"
                ),
            )
        )
    elif enrichment.gov_ghg_factor_kg_co2e is not None:
        factors.append(
            ScoreFactor(
                factor="Gov GHG benchmark",
                impact=(
                    f"{enrichment.gov_ghg_asset_class}: {enrichment.gov_ghg_factor_kg_co2e:,.0f} kg CO₂e/yr "
                    f"({enrichment.gov_ghg_source})"
                ),
            )
        )
    return factors[:3]


async def score_claims(
    claims: list[ClaimInput],
    *,
    use_ollama: bool,
    use_external_data: bool = False,
) -> ScoreResponse:
    ollama_available = await check_ollama_available() if use_ollama else False
    enrichment_cache: dict[str, Any] = {}

    if use_external_data:
        enrichments = await asyncio.gather(
            *[enrich_claim(claim, enabled=True, cache=enrichment_cache) for claim in claims]
        )
    else:
        enrichments = [None] * len(claims)

    scored: list[ScoredClaim] = []

    for claim, enrichment in zip(claims, enrichments):
        category, source = await classify_asset(
            claim.asset_type,
            claim.settlement_type,
            use_ollama=ollama_available,
        )
        alternatives = suggest_alternatives(claim.asset_type, category)
        greener_savings = alternatives[0].estimated_co2_savings_kg or 0 if alternatives else 0
        green_score = compute_green_score(
            category,
            claim.settlement_type,
            claim.repair_cost,
            claim.asset_type,
            claim.fuel_type,
            claim.vehicle_age_years,
            claim.mileage,
        )
        settlement_options = build_settlement_co2_options(claim, category, greener_savings)
        is_high_carbon = category.value == "HIGH"
        score_factors = build_score_factors(
            category,
            claim.settlement_type,
            claim.repair_cost,
            claim.asset_type,
            claim.fuel_type,
            claim.vehicle_age_years,
            claim.mileage,
            green_score,
        )
        if use_external_data:
            score_factors = _append_external_factor(score_factors, enrichment)

        scored.append(
            ScoredClaim(
                claim_id=claim.claim_id,
                asset_type=claim.asset_type,
                repair_cost=claim.repair_cost,
                settlement_type=claim.settlement_type,
                location=claim.location,
                vehicle_age_years=claim.vehicle_age_years,
                mileage=claim.mileage,
                fuel_type=claim.fuel_type,
                postcode_area=extract_postcode_area(claim.location),
                carbon_category=category,
                green_score=green_score,
                sustainability_leverage=compute_sustainability_leverage(
                    category, claim.repair_cost, claim.settlement_type
                ),
                is_high_carbon=is_high_carbon,
                is_motor_claim=is_motor_claim(claim.asset_type),
                greener_alternatives=alternatives if is_high_carbon or category.value == "MEDIUM" else alternatives[:1],
                settlement_co2_options=settlement_options,
                score_factors=score_factors,
                classification_source=source,
                external_enrichment=enrichment,
            )
        )

    high_carbon = [claim for claim in scored if claim.is_high_carbon]
    co2_total = sum(
        max(option.co2_avoided_kg for option in claim.settlement_co2_options)
        for claim in high_carbon
    )
    leverage = sum(claim.repair_cost for claim in high_carbon)
    top_interventions = sorted(
        scored,
        key=lambda claim: (claim.is_high_carbon, claim.sustainability_leverage, claim.repair_cost),
        reverse=True,
    )[:3]

    baseline_co2 = sum(
        next(option.annual_co2e_kg for option in claim.settlement_co2_options if option.settlement_type == "Repair")
        for claim in high_carbon
    )
    reduction_pct = round((co2_total / baseline_co2 * 100) if baseline_co2 else 0, 1)

    summary = PortfolioSummary(
        total_claims=len(scored),
        high_carbon_claims=len(high_carbon),
        average_green_score=round(sum(claim.green_score for claim in scored) / len(scored), 1),
        total_estimated_co2_savings_kg=round(co2_total, 1),
        portfolio_leverage_gbp=leverage,
        top_intervention_claims=[claim.claim_id for claim in top_interventions if claim.is_high_carbon],
        targeted_category=TARGETED_CATEGORY,
        reduction_potential_pct=reduction_pct,
    )

    return ScoreResponse(
        claims=scored,
        summary=summary,
        heatmap=build_heatmap(scored),
        ollama_available=ollama_available,
        external_data_enabled=use_external_data,
        external_sources_available=external_sources_status(),
    )
