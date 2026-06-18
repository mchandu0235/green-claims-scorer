from typing import Optional

from app.models import CarbonCategory, GreenerAlternative

ALTERNATIVES: dict[str, list[GreenerAlternative]] = {
    "petrol": [
        GreenerAlternative(
            title="EV voucher settlement",
            description="Offer a voucher toward an electric vehicle instead of like-for-like petrol replacement.",
            estimated_co2_savings_kg=3200,
        ),
        GreenerAlternative(
            title="Public transport credit",
            description="Provide multi-year public transport credits for urban claimants.",
            estimated_co2_savings_kg=1800,
        ),
    ],
    "diesel": [
        GreenerAlternative(
            title="Electric van upgrade",
            description="Settle with an electric commercial van subsidy for last-mile fleets.",
            estimated_co2_savings_kg=4100,
        ),
        GreenerAlternative(
            title="Cargo bike fleet scheme",
            description="Support e-cargo bike replacement for short urban routes.",
            estimated_co2_savings_kg=2900,
        ),
    ],
    "gas boiler": [
        GreenerAlternative(
            title="Heat pump installation grant",
            description="Fund air-source heat pump replacement instead of gas boiler repair.",
            estimated_co2_savings_kg=2400,
        ),
    ],
    "oil-fired": [
        GreenerAlternative(
            title="Heat pump conversion",
            description="Replace oil-fired heating with an electric heat pump system.",
            estimated_co2_savings_kg=3500,
        ),
    ],
    "hvac": [
        GreenerAlternative(
            title="Electric HVAC retrofit",
            description="Upgrade to high-efficiency electric heat recovery ventilation.",
            estimated_co2_savings_kg=5200,
        ),
        GreenerAlternative(
            title="Building efficiency bundle",
            description="Combine insulation improvements with electrified HVAC replacement.",
            estimated_co2_savings_kg=6800,
        ),
    ],
    "hybrid": [
        GreenerAlternative(
            title="Full EV upgrade incentive",
            description="Top up settlement to move hybrid owners to a fully electric vehicle.",
            estimated_co2_savings_kg=1400,
        ),
    ],
    "commercial property": [
        GreenerAlternative(
            title="Green rebuild specification",
            description="Rebuild with heat pumps, solar PV, and improved envelope insulation.",
            estimated_co2_savings_kg=12000,
        ),
    ],
}


def _match_key(asset_type: str) -> Optional[str]:
    normalized = asset_type.lower()
    for key in ALTERNATIVES:
        if key in normalized:
            return key
    return None


def suggest_alternatives(asset_type: str, carbon_category: CarbonCategory) -> list[GreenerAlternative]:
    if carbon_category == CarbonCategory.LOW:
        return [
            GreenerAlternative(
                title="Maintain low-carbon asset",
                description="Asset already low-carbon; prioritize efficient repair or certified green replacement.",
                estimated_co2_savings_kg=200,
            )
        ]

    key = _match_key(asset_type)
    if key:
        return ALTERNATIVES[key]

    return [
        GreenerAlternative(
            title="Low-carbon replacement review",
            description="Offer a sustainability review and greener replacement options at settlement.",
            estimated_co2_savings_kg=900,
        )
    ]
