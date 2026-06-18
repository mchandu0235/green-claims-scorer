export function buildSingleClaimView(result, claim) {
  const co2Savings = claim.is_high_carbon
    ? Math.max(...claim.settlement_co2_options.map((option) => option.co2_avoided_kg), 0)
    : Math.max(...claim.settlement_co2_options.map((option) => option.co2_avoided_kg), 0);

  const repairOption = claim.settlement_co2_options.find(
    (option) => option.settlement_type === "Repair",
  );
  const baseline = repairOption?.annual_co2e_kg ?? 0;
  const reductionPct = baseline ? Math.round((co2Savings / baseline) * 1000) / 10 : 0;

  return {
    ...result,
    claims: [claim],
    heatmap: result.heatmap.filter((region) => region.postcode_area === claim.postcode_area),
    summary: {
      ...result.summary,
      total_claims: 1,
      high_carbon_claims: claim.is_high_carbon ? 1 : 0,
      average_green_score: claim.green_score,
      total_estimated_co2_savings_kg: co2Savings,
      portfolio_leverage_gbp: claim.is_high_carbon ? claim.repair_cost : 0,
      top_intervention_claims: [claim.claim_id],
      reduction_potential_pct: reductionPct,
      targeted_category: `${claim.asset_type} · ${claim.location}`,
    },
  };
}

export function findClaimByQuery(claims, query) {
  const normalized = query.trim().toUpperCase();
  if (!normalized) return null;
  return (
    claims.find((claim) => claim.claim_id.toUpperCase() === normalized) ??
    claims.find((claim) => claim.claim_id.toUpperCase().includes(normalized)) ??
    null
  );
}
