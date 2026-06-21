export function formatCurrency(value) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 0,
  }).format(value);
}

export function impactLabel(category) {
  if (category === "HIGH") return "High carbon";
  if (category === "MEDIUM") return "Medium";
  return "Low carbon";
}

export function settlementName(type) {
  const key = type.toLowerCase();
  if (key.includes("repair")) return "Repair";
  if (key.includes("replace")) return "Replace";
  if (key.includes("write-off")) return "Write-off";
  return type;
}

export function parseFactorImpact(impact) {
  const match = impact.match(/^([+\u2212-]?\d+ pts):\s*(.*)$/u);
  if (match) {
    return { delta: match[1], detail: match[2] };
  }
  return { delta: null, detail: impact };
}

export function buildSnapshotItems(claim) {
  return [
    { label: "Location", value: `${claim.location} (${claim.postcode_area})` },
    { label: "Settlement", value: claim.settlement_type },
    { label: "Repair cost", value: formatCurrency(claim.repair_cost) },
    { label: "Asset type", value: claim.asset_type },
    ...(claim.is_motor_claim && claim.fuel_type ? [{ label: "Fuel", value: claim.fuel_type }] : []),
    ...(claim.is_motor_claim && claim.vehicle_age_years != null
      ? [{ label: "Vehicle age", value: `${claim.vehicle_age_years} years` }]
      : []),
    ...(claim.is_motor_claim && claim.mileage != null
      ? [{ label: "Mileage", value: `${claim.mileage.toLocaleString()} mi` }]
      : []),
  ];
}
