"""Pre- and post-scoring validation for claim datasets."""

from __future__ import annotations

from app.models import ClaimInput, ScoreResponse, ValidationReport
from app.motor import is_motor_claim

KNOWN_SETTLEMENTS = {"repair", "replace", "write-off", "rebuild"}
KNOWN_FUEL_TYPES = {"petrol", "diesel", "electric", "hybrid"}


def validate_claims_before(claims: list[ClaimInput]) -> ValidationReport:
    errors: list[str] = []
    warnings: list[str] = []
    seen_ids: set[str] = set()

    if not claims:
        errors.append("Dataset is empty — at least one claim is required.")
        return ValidationReport(
            before_errors=errors,
            before_warnings=warnings,
            after_errors=[],
            after_warnings=[],
            passed=False,
        )

    for claim in claims:
        prefix = claim.claim_id or "(missing id)"

        if not claim.claim_id.strip():
            errors.append(f"{prefix}: claim_id is required.")
        elif claim.claim_id in seen_ids:
            errors.append(f"{prefix}: duplicate claim_id.")
        seen_ids.add(claim.claim_id)

        if not claim.asset_type.strip():
            errors.append(f"{prefix}: asset_type is required.")

        if not claim.location.strip():
            errors.append(f"{prefix}: location is required.")

        if claim.repair_cost < 0:
            errors.append(f"{prefix}: repair_cost cannot be negative.")

        settlement = claim.settlement_type.strip().lower()
        if not settlement:
            errors.append(f"{prefix}: settlement_type is required.")
        elif settlement not in KNOWN_SETTLEMENTS:
            warnings.append(
                f"{prefix}: settlement_type '{claim.settlement_type}' is uncommon — "
                f"expected one of Repair, Replace, Write-off, Rebuild."
            )

        if is_motor_claim(claim.asset_type):
            fuel = (claim.fuel_type or "").strip().lower()
            if fuel and fuel not in KNOWN_FUEL_TYPES:
                warnings.append(f"{prefix}: fuel_type '{claim.fuel_type}' is not a standard motor fuel.")
            if claim.vehicle_age_years is None:
                warnings.append(f"{prefix}: motor claim has no vehicle_age_years — scoring uses defaults.")
            if claim.mileage is None:
                warnings.append(f"{prefix}: motor claim has no mileage — scoring uses defaults.")

        if claim.vehicle_age_years is not None and claim.vehicle_age_years > 40:
            warnings.append(f"{prefix}: vehicle_age_years looks unusually high ({claim.vehicle_age_years}).")

        if claim.mileage is not None and claim.mileage > 500_000:
            warnings.append(f"{prefix}: mileage looks unusually high ({claim.mileage:,}).")

    passed = len(errors) == 0
    return ValidationReport(
        before_errors=errors,
        before_warnings=warnings,
        after_errors=[],
        after_warnings=[],
        passed=passed,
    )


def validate_scores_after(result: ScoreResponse) -> ValidationReport:
    errors: list[str] = []
    warnings: list[str] = []

    if len(result.claims) != result.summary.total_claims:
        errors.append(
            f"Summary total_claims ({result.summary.total_claims}) "
            f"does not match scored claims ({len(result.claims)})."
        )

    high_from_flags = sum(1 for claim in result.claims if claim.is_high_carbon)
    if high_from_flags != result.summary.high_carbon_claims:
        errors.append(
            f"Summary high_carbon_claims ({result.summary.high_carbon_claims}) "
            f"does not match flagged claims ({high_from_flags})."
        )

    heatmap_total = sum(region.claim_count for region in result.heatmap)
    if heatmap_total != len(result.claims):
        warnings.append(
            f"Heatmap maps {heatmap_total} claims but {len(result.claims)} were scored — "
            "check postcode_area grouping."
        )

    for claim in result.claims:
        prefix = claim.claim_id

        if not (0 <= claim.green_score <= 100):
            errors.append(f"{prefix}: green_score {claim.green_score} is outside 0–100.")

        if claim.is_high_carbon and claim.carbon_category.value != "HIGH":
            errors.append(f"{prefix}: is_high_carbon=True but category is {claim.carbon_category.value}.")

        if not claim.score_factors:
            warnings.append(f"{prefix}: no explainability factors returned.")

        if claim.is_high_carbon and not claim.greener_alternatives:
            warnings.append(f"{prefix}: high-carbon claim has no greener alternatives.")

        if not claim.postcode_area.strip():
            warnings.append(f"{prefix}: postcode_area could not be derived from location.")

    passed = len(errors) == 0
    return ValidationReport(
        before_errors=[],
        before_warnings=[],
        after_errors=errors,
        after_warnings=warnings,
        passed=passed,
    )


def merge_validation(before: ValidationReport, after: ValidationReport) -> ValidationReport:
    return ValidationReport(
        before_errors=before.before_errors,
        before_warnings=before.before_warnings,
        after_errors=after.after_errors,
        after_warnings=after.after_warnings,
        passed=before.passed and after.passed,
    )
