from typing import Any, Optional

# Offline fallback for UK locations when live APIs are blocked or slow.
LOCATION_FALLBACK: dict[str, dict[str, Any]] = {
    "SE1": {"admin_district": "Southwark", "region": "London", "country": "England", "latitude": 51.498, "longitude": -0.088},
    "EC2": {"admin_district": "City of London", "region": "London", "country": "England", "latitude": 51.515, "longitude": -0.09},
    "SW1": {"admin_district": "Westminster", "region": "London", "country": "England", "latitude": 51.501, "longitude": -0.142},
    "E1": {"admin_district": "Tower Hamlets", "region": "London", "country": "England", "latitude": 51.517, "longitude": -0.061},
    "M1": {"admin_district": "Manchester", "region": "North West", "country": "England", "latitude": 53.48, "longitude": -2.24},
    "B1": {"admin_district": "Birmingham", "region": "West Midlands", "country": "England", "latitude": 52.48, "longitude": -1.89},
    "LS1": {"admin_district": "Leeds", "region": "Yorkshire and The Humber", "country": "England", "latitude": 53.8, "longitude": -1.55},
    "G2": {"admin_district": "Glasgow", "region": "Scotland", "country": "Scotland", "latitude": 55.86, "longitude": -4.25},
    "EH1": {"admin_district": "Edinburgh", "region": "Scotland", "country": "Scotland", "latitude": 55.95, "longitude": -3.19},
    "BS1": {"admin_district": "Bristol", "region": "South West", "country": "England", "latitude": 51.45, "longitude": -2.59},
    "CF10": {"admin_district": "Cardiff", "region": "Wales", "country": "Wales", "latitude": 51.48, "longitude": -3.18},
    "L1": {"admin_district": "Liverpool", "region": "North West", "country": "England", "latitude": 53.408, "longitude": -2.991},
    "NE1": {"admin_district": "Newcastle", "region": "North East", "country": "England", "latitude": 54.978, "longitude": -1.614},
    "S1": {"admin_district": "Sheffield", "region": "Yorkshire and The Humber", "country": "England", "latitude": 53.381, "longitude": -1.470},
    "NG1": {"admin_district": "Nottingham", "region": "East Midlands", "country": "England", "latitude": 52.954, "longitude": -1.158},
    "SO14": {"admin_district": "Southampton", "region": "South East", "country": "England", "latitude": 50.909, "longitude": -1.404},
    "BN1": {"admin_district": "Brighton", "region": "South East", "country": "England", "latitude": 50.822, "longitude": -0.137},
    "OX1": {"admin_district": "Oxford", "region": "South East", "country": "England", "latitude": 51.752, "longitude": -1.258},
    "CB1": {"admin_district": "Cambridge", "region": "East of England", "country": "England", "latitude": 52.205, "longitude": 0.121},
    "EX1": {"admin_district": "Exeter", "region": "South West", "country": "England", "latitude": 50.72, "longitude": -3.53},
    "NR1": {"admin_district": "Norwich", "region": "East of England", "country": "England", "latitude": 52.630, "longitude": 1.297},
    "PL1": {"admin_district": "Plymouth", "region": "South West", "country": "England", "latitude": 50.371, "longitude": -4.142},
    "BT1": {"admin_district": "Belfast", "region": "Northern Ireland", "country": "Northern Ireland", "latitude": 54.597, "longitude": -5.930},
    "AB10": {"admin_district": "Aberdeen", "region": "Scotland", "country": "Scotland", "latitude": 57.149, "longitude": -2.094},
    "MANCHESTER": {"admin_district": "Manchester", "region": "North West", "country": "England", "latitude": 53.48, "longitude": -2.24},
    "BRISTOL": {"admin_district": "Bristol", "region": "South West", "country": "England", "latitude": 51.45, "longitude": -2.59},
    "EDINBURGH": {"admin_district": "Edinburgh", "region": "Scotland", "country": "Scotland", "latitude": 55.95, "longitude": -3.19},
    "LEEDS": {"admin_district": "Leeds", "region": "Yorkshire and The Humber", "country": "England", "latitude": 53.8, "longitude": -1.55},
    "BIRMINGHAM": {"admin_district": "Birmingham", "region": "West Midlands", "country": "England", "latitude": 52.48, "longitude": -1.89},
    "EXETER": {"admin_district": "Exeter", "region": "South West", "country": "England", "latitude": 50.72, "longitude": -3.53},
    "CARDIFF": {"admin_district": "Cardiff", "region": "Wales", "country": "Wales", "latitude": 51.48, "longitude": -3.18},
    "GLASGOW": {"admin_district": "Glasgow", "region": "Scotland", "country": "Scotland", "latitude": 55.86, "longitude": -4.25},
    "LONDON": {"admin_district": "London", "region": "London", "country": "England", "latitude": 51.507, "longitude": -0.128},
}

DEFAULT_GRID_CARBON = {
    "forecast_gco2_kwh": 185.0,
    "index": "moderate",
    "region": "National estimate (GB)",
    "source": "UK grid carbon estimate (offline fallback)",
}


def lookup_location_fallback(postcode_area: str) -> Optional[dict[str, Any]]:
    key = postcode_area.upper().strip()
    if key in LOCATION_FALLBACK:
        return LOCATION_FALLBACK[key]
    city = postcode_area.split(",")[0].strip().upper()
    return LOCATION_FALLBACK.get(city)
