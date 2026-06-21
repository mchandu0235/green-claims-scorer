from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class CarbonCategory(str, Enum):
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"


class ClaimInput(BaseModel):
    claim_id: str
    asset_type: str
    repair_cost: float = Field(ge=0)
    settlement_type: str
    location: str
    vehicle_age_years: Optional[int] = Field(default=None, ge=0)
    mileage: Optional[int] = Field(default=None, ge=0)
    fuel_type: Optional[str] = None


class GreenerAlternative(BaseModel):
    title: str
    description: str
    estimated_co2_savings_kg: Optional[float] = None


class SettlementCo2Option(BaseModel):
    settlement_type: str
    description: str
    annual_co2e_kg: float
    co2_avoided_kg: float
    is_current: bool
    is_recommended: bool


class ScoreFactor(BaseModel):
    factor: str
    impact: str


class ExternalEnrichment(BaseModel):
    enabled: bool
    sources: list[str]
    postcode_district: str
    admin_district: Optional[str] = None
    region: Optional[str] = None
    country: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    grid_carbon_gco2_kwh: Optional[float] = None
    grid_carbon_index: Optional[str] = None
    grid_region: Optional[str] = None
    epc_main_heating: Optional[str] = None
    epc_energy_rating: Optional[str] = None
    epc_property_type: Optional[str] = None
    gov_ghg_factor_kg_co2e: Optional[float] = None
    gov_ghg_asset_class: Optional[str] = None
    gov_ghg_source: Optional[str] = None
    notes: Optional[str] = None


class ScoredClaim(BaseModel):
    claim_id: str
    asset_type: str
    repair_cost: float
    settlement_type: str
    location: str
    vehicle_age_years: Optional[int] = None
    mileage: Optional[int] = None
    fuel_type: Optional[str] = None
    postcode_area: str
    carbon_category: CarbonCategory
    green_score: int = Field(ge=0, le=100)
    sustainability_leverage: int = Field(ge=0, le=100)
    is_high_carbon: bool
    is_motor_claim: bool
    greener_alternatives: list[GreenerAlternative]
    settlement_co2_options: list[SettlementCo2Option]
    score_factors: list[ScoreFactor]
    classification_source: str
    score_source: str = "rules"
    external_enrichment: Optional[ExternalEnrichment] = None


class HeatmapRegion(BaseModel):
    region_label: str
    postcode_area: str
    claim_count: int
    high_carbon_count: int
    avg_green_score: float
    carbon_intensity_index: float
    total_co2_at_risk_kg: float
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class PortfolioSummary(BaseModel):
    total_claims: int
    high_carbon_claims: int
    average_green_score: float
    total_estimated_co2_savings_kg: float
    portfolio_leverage_gbp: float
    top_intervention_claims: list[str]
    targeted_category: str
    reduction_potential_pct: float


class ValidationReport(BaseModel):
    before_errors: list[str] = Field(default_factory=list)
    before_warnings: list[str] = Field(default_factory=list)
    after_errors: list[str] = Field(default_factory=list)
    after_warnings: list[str] = Field(default_factory=list)
    passed: bool = True


class ImportFromApiRequest(BaseModel):
    url: str = Field(min_length=8, description="HTTP(S) URL returning a JSON claims array")
    api_token: Optional[str] = Field(
        default=None,
        description="Optional Bearer token sent as Authorization header",
    )


class ScoreResponse(BaseModel):
    claims: list[ScoredClaim]
    summary: PortfolioSummary
    heatmap: list[HeatmapRegion]
    ollama_available: bool
    external_data_enabled: bool = False
    external_sources_available: dict[str, bool] = Field(default_factory=dict)
    validation: Optional[ValidationReport] = None
