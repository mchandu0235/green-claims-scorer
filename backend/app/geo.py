import re
from typing import Optional, Tuple

from app.enrichment.fallback_geo import lookup_location_fallback
from app.models import HeatmapRegion, ScoredClaim

POSTCODE_PATTERN = re.compile(r"\b([A-Z]{1,2}\d{1,2}[A-Z]?)\b", re.IGNORECASE)


def extract_postcode_area(location: str) -> str:
    match = POSTCODE_PATTERN.search(location.upper())
    if match:
        return match.group(1).upper()
    return location.split(",")[0].strip().title()


def _region_coordinates(area: str, claims: list[ScoredClaim]) -> Tuple[Optional[float], Optional[float]]:
    for claim in claims:
        enrichment = claim.external_enrichment
        if enrichment and enrichment.latitude is not None and enrichment.longitude is not None:
            return enrichment.latitude, enrichment.longitude

    fallback = lookup_location_fallback(area) or lookup_location_fallback(claims[0].location)
    if fallback:
        return fallback.get("latitude"), fallback.get("longitude")
    return None, None


def build_heatmap(scored_claims: list[ScoredClaim]) -> list[HeatmapRegion]:
    grouped: dict[str, list[ScoredClaim]] = {}
    for claim in scored_claims:
        grouped.setdefault(claim.postcode_area, []).append(claim)

    regions: list[HeatmapRegion] = []
    for area, claims in grouped.items():
        high_count = sum(1 for claim in claims if claim.is_high_carbon)
        avg_score = sum(claim.green_score for claim in claims) / len(claims)
        co2_at_risk = sum(
            option.co2_avoided_kg
            for claim in claims
            for option in claim.settlement_co2_options
            if option.is_recommended
        )
        intensity = round(max(0.0, min(100.0, 100 - avg_score + high_count * 8)), 1)
        latitude, longitude = _region_coordinates(area, claims)

        regions.append(
            HeatmapRegion(
                region_label=area,
                postcode_area=area,
                claim_count=len(claims),
                high_carbon_count=high_count,
                avg_green_score=round(avg_score, 1),
                carbon_intensity_index=intensity,
                total_co2_at_risk_kg=round(co2_at_risk, 1),
                latitude=latitude,
                longitude=longitude,
            )
        )

    return sorted(regions, key=lambda region: region.carbon_intensity_index)
