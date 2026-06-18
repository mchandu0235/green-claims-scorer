import asyncio
from typing import Any, Optional

import httpx

from app.enrichment.building_profile import infer_building_profile
from app.enrichment.carbon_intensity_client import fetch_grid_intensity
from app.enrichment.epc_client import epc_credentials_configured, fetch_epc_by_postcode
from app.enrichment.fallback_geo import DEFAULT_GRID_CARBON, lookup_location_fallback
from app.enrichment.ghg_factors import GHG_SOURCE, lookup_ghg_factor_kg
from app.enrichment.postcodes_client import fetch_outcode_data
from app.geo import extract_postcode_area
from app.models import ClaimInput, ExternalEnrichment

HTTP_CLIENT_KWARGS = {"timeout": 6.0, "trust_env": False}


def external_sources_status() -> dict[str, bool]:
    return {
        "postcodes_io": True,
        "carbon_intensity_api": True,
        "ghg_conversion_factors": True,
        "offline_fallback": True,
        "epc_open_data": epc_credentials_configured(),
    }


async def enrich_claim(
    claim: ClaimInput,
    *,
    enabled: bool,
    cache: dict[str, Any],
) -> Optional[ExternalEnrichment]:
    if not enabled:
        return None

    postcode_area = extract_postcode_area(claim.location)
    sources: list[str] = ["UK GHG conversion factors"]
    notes: list[str] = []

    ghg_kg, ghg_asset_class = lookup_ghg_factor_kg(claim.asset_type, claim.fuel_type)

    outcode_data, grid_data, epc_data = await asyncio.gather(
        fetch_outcode_data(postcode_area, cache),
        fetch_grid_intensity(postcode_area, cache),
        fetch_epc_by_postcode(postcode_area, cache),
    )

    admin_district: Optional[str] = None
    region: Optional[str] = None
    country: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    if outcode_data:
        sources.append("Postcodes.io")
        admin_list = outcode_data.get("admin_district") or []
        admin_district = admin_list[0] if admin_list else None
        region_list = outcode_data.get("region") or []
        region = region_list[0] if region_list else None
        country_list = outcode_data.get("country") or []
        country = country_list[0] if country_list else None
        latitude = outcode_data.get("latitude")
        longitude = outcode_data.get("longitude")
    else:
        fallback = lookup_location_fallback(postcode_area) or lookup_location_fallback(claim.location)
        if fallback:
            sources.append("UK location fallback")
            admin_district = fallback.get("admin_district")
            region = fallback.get("region")
            country = fallback.get("country")
            latitude = fallback.get("latitude")
            longitude = fallback.get("longitude")
        else:
            admin_district = claim.location.split(",")[0].strip()
            notes.append("Using claim location text — live postcode lookup unavailable")

    grid_gco2: Optional[float] = None
    grid_index: Optional[str] = None
    grid_region: Optional[str] = None
    if grid_data:
        sources.append(grid_data["source"])
        grid_gco2 = grid_data.get("forecast_gco2_kwh")
        grid_index = grid_data.get("index")
        grid_region = grid_data.get("region")
    else:
        sources.append(DEFAULT_GRID_CARBON["source"])
        grid_gco2 = DEFAULT_GRID_CARBON["forecast_gco2_kwh"]
        grid_index = DEFAULT_GRID_CARBON["index"]
        grid_region = DEFAULT_GRID_CARBON["region"]

    epc_heating: Optional[str] = None
    epc_rating: Optional[str] = None
    epc_property: Optional[str] = None
    if epc_data:
        sources.append(epc_data["source"])
        epc_heating = epc_data.get("main_heating")
        epc_rating = epc_data.get("energy_rating")
        epc_property = epc_data.get("property_type")
    else:
        inferred_heating, inferred_rating, inferred_property = infer_building_profile(claim.asset_type)
        if inferred_heating:
            sources.append("Building profile (inferred from asset type)")
            epc_heating = inferred_heating
            epc_rating = inferred_rating
            epc_property = inferred_property

    return ExternalEnrichment(
        enabled=True,
        sources=sources,
        postcode_district=postcode_area,
        admin_district=admin_district,
        region=region,
        country=country,
        latitude=latitude,
        longitude=longitude,
        grid_carbon_gco2_kwh=grid_gco2,
        grid_carbon_index=grid_index,
        grid_region=grid_region,
        epc_main_heating=epc_heating,
        epc_energy_rating=epc_rating,
        epc_property_type=epc_property,
        gov_ghg_factor_kg_co2e=ghg_kg,
        gov_ghg_asset_class=ghg_asset_class,
        gov_ghg_source=GHG_SOURCE,
        notes=" · ".join(notes) if notes else None,
    )
