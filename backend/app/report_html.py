from html import escape

from app.models import ScoreResponse


def render_report_html(result: ScoreResponse) -> str:
    summary = result.summary
    rows = []
    for claim in result.claims:
        alts = "".join(
            f"<li><strong>{escape(alt.title)}</strong>: {escape(alt.description)}"
            f"{f' ({alt.estimated_co2_savings_kg:,.0f} kg CO₂e)' if alt.estimated_co2_savings_kg else ''}"
            f"</li>"
            for alt in claim.greener_alternatives
        )
        co2_opts = "".join(
            f"<li><strong>{escape(opt.settlement_type)}</strong>: {opt.co2_avoided_kg:,.0f} kg avoided"
            f"{' ★ recommended' if opt.is_recommended else ''}"
            f"{' (current)' if opt.is_current else ''}</li>"
            for opt in claim.settlement_co2_options
        )
        factors = "".join(
            f"<li><strong>{escape(f.factor)}</strong>: {escape(f.impact)}</li>"
            for f in claim.score_factors
        )
        motor = ""
        if claim.is_motor_claim:
            motor = f"<br><small>Motor: {claim.fuel_type or 'n/a'}, {claim.vehicle_age_years or 'n/a'} yrs, {claim.mileage or 'n/a'} mi</small>"

        rows.append(
            f"""
            <tr>
              <td>{escape(claim.claim_id)}<br><small>{escape(claim.location)} ({escape(claim.postcode_area)})</small></td>
              <td>{escape(claim.asset_type)}{motor}<br><small>£{claim.repair_cost:,.0f}</small></td>
              <td><span class="badge {claim.carbon_category.value.lower()}">{claim.carbon_category.value}</span></td>
              <td class="score">{claim.green_score}<br><small>Leverage {claim.sustainability_leverage}</small></td>
              <td>{escape(claim.settlement_type)}</td>
              <td><ul>{co2_opts}</ul></td>
              <td><ul>{alts}</ul></td>
              <td><ul>{factors}</ul></td>
            </tr>
            """
        )

    heatmap_cells = "".join(
        f"""
        <div class="heat-cell intensity-{min(5, int(region.carbon_intensity_index // 20))}">
          <strong>{escape(region.region_label)}</strong>
          <span>{region.high_carbon_count}/{region.claim_count} high-carbon</span>
          <span>{region.carbon_intensity_index:.0f} intensity</span>
          <span>{region.total_co2_at_risk_kg:,.0f} kg at risk</span>
        </div>
        """
        for region in result.heatmap
    )

    top_ids = ", ".join(summary.top_intervention_claims) or "None"
    ollama = "Ollama + rules fallback" if result.ollama_available else "Rules-based classification"

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Green Claims Report</title>
  <style>
    body {{ font-family: Inter, system-ui, sans-serif; margin: 0; background: #f8fafc; color: #0f172a; }}
    main {{ max-width: 1200px; margin: 0 auto; padding: 2rem 1.5rem 3rem; }}
    h1 {{ margin-bottom: 0.25rem; }}
    .meta {{ color: #475569; margin-bottom: 1.5rem; }}
    .grid {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }}
    .card {{ background: white; border: 1px solid #e2e8f0; border-radius: 1rem; padding: 1rem; }}
    .card h3 {{ margin: 0 0 0.35rem; font-size: 0.875rem; color: #64748b; }}
    .card strong {{ font-size: 1.5rem; }}
    .heatmap {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 0.75rem; margin-bottom: 1.5rem; }}
    .heat-cell {{ border-radius: 0.75rem; padding: 0.85rem; color: white; display: flex; flex-direction: column; gap: 0.2rem; }}
    .heat-cell span {{ font-size: 0.85rem; opacity: 0.95; }}
    .intensity-0 {{ background: #059669; }} .intensity-1 {{ background: #65a30d; }}
    .intensity-2 {{ background: #ca8a04; }} .intensity-3 {{ background: #ea580c; }}
    .intensity-4 {{ background: #dc2626; }} .intensity-5 {{ background: #991b1b; }}
    table {{ width: 100%; border-collapse: collapse; background: white; border: 1px solid #e2e8f0; border-radius: 1rem; overflow: hidden; }}
    th, td {{ padding: 0.85rem 1rem; border-bottom: 1px solid #e2e8f0; vertical-align: top; text-align: left; }}
    th {{ font-size: 0.8rem; text-transform: uppercase; color: #64748b; }}
    .badge {{ border-radius: 999px; padding: 0.2rem 0.55rem; font-size: 0.75rem; font-weight: 700; }}
    .badge.high {{ background: #fee2e2; color: #991b1b; }}
    .badge.medium {{ background: #fef3c7; color: #92400e; }}
    .badge.low {{ background: #dcfce7; color: #166534; }}
    .score {{ font-weight: 700; font-size: 1.1rem; }}
    ul {{ margin: 0; padding-left: 1.1rem; }}
    .demo {{ background: white; border: 1px solid #e2e8f0; border-radius: 1rem; padding: 1rem 1.25rem; margin-bottom: 1.5rem; }}
    .demo h3 {{ margin-top: 0; }}
  </style>
</head>
<body>
  <main>
    <h1>Green Claims Portfolio Report</h1>
    <p class="meta">Claim-level scores and portfolio summary · {escape(ollama)}</p>

    <section class="demo">
      <h3>Demo narrative</h3>
      <p><strong>Problem:</strong> {escape(summary.targeted_category)} — frequent, high-impact claims.</p>
      <p><strong>Tool:</strong> Live scoring of {summary.total_claims} claims with CO₂ estimates and greener alternatives.</p>
      <p><strong>Future:</strong> DVLA vehicle data, EPC ratings, supplier carbon factors, and handler outcome feedback.</p>
    </section>

    <h2>Portfolio Summary</h2>
    <section class="grid">
      <div class="card"><h3>Total claims</h3><strong>{summary.total_claims}</strong></div>
      <div class="card"><h3>High-carbon claims</h3><strong>{summary.high_carbon_claims}</strong></div>
      <div class="card"><h3>Average green score</h3><strong>{summary.average_green_score}</strong></div>
      <div class="card"><h3>CO₂ reduction potential</h3><strong>{summary.reduction_potential_pct}%</strong></div>
      <div class="card"><h3>Potential CO₂ savings</h3><strong>{summary.total_estimated_co2_savings_kg:,.0f} kg</strong></div>
      <div class="card"><h3>Top interventions</h3><strong style="font-size:1rem">{escape(top_ids)}</strong></div>
    </section>

    <h2>Postcode Carbon Heatmap</h2>
    <section class="heatmap">{heatmap_cells}</section>

    <h2>Claim-Level Scores</h2>
    <table>
      <thead>
        <tr>
          <th>Claim</th><th>Asset</th><th>Carbon</th><th>Green score</th>
          <th>Settlement</th><th>CO₂ by settlement</th><th>Alternatives</th><th>Top 3 factors</th>
        </tr>
      </thead>
      <tbody>{"".join(rows)}</tbody>
    </table>
  </main>
</body>
</html>"""
