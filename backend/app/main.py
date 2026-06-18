import csv
import io
from pathlib import Path
from typing import Optional, Union

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, RedirectResponse

from app.enrichment.service import external_sources_status
from app.models import ClaimInput, ScoreResponse, ScoredClaim
from app.report_html import render_report_html
from app.scoring_service import score_claims

SAMPLE_DATA = Path(__file__).resolve().parents[1] / "data" / "sample_claims.csv"
LARGE_DATA = Path(__file__).resolve().parents[1] / "data" / "claims_large.csv"

app = FastAPI(
    title="Green Claims Scorer API",
    description="Carbon triage REST API for insurance claims platform integration",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _optional_int(value: str) -> Optional[int]:
    if not value:
        return None
    return int(float(value))


def _parse_claim_row(row: dict[str, str]) -> ClaimInput:
    normalized = {key.strip().lower().replace(" ", "_"): value.strip() for key, value in row.items()}
    cost_key = "repair_cost" if "repair_cost" in normalized else "est._value_ (£)"
    if cost_key not in normalized:
        for key in normalized:
            if "value" in key or "cost" in key:
                cost_key = key
                break

    return ClaimInput(
        claim_id=normalized.get("claim_id", normalized.get("claim id", "")),
        asset_type=normalized.get("asset_type", normalized.get("asset type", "")),
        repair_cost=float(normalized[cost_key].replace(",", "").replace("£", "")),
        settlement_type=normalized.get("settlement_type", normalized.get("settlement type", "")),
        location=normalized.get("location", ""),
        vehicle_age_years=_optional_int(normalized.get("vehicle_age_years", "")),
        mileage=_optional_int(normalized.get("mileage", "")),
        fuel_type=normalized.get("fuel_type") or None,
    )


async def _load_sample_claims() -> list[ClaimInput]:
    if not SAMPLE_DATA.exists():
        raise HTTPException(status_code=404, detail="Sample dataset not found")
    with SAMPLE_DATA.open(newline="", encoding="utf-8") as handle:
        return [_parse_claim_row(row) for row in csv.DictReader(handle)]


async def _load_large_claims() -> list[ClaimInput]:
    if not LARGE_DATA.exists():
        raise HTTPException(status_code=404, detail="Large dataset not found — run backend/scripts/generate_claims.py")
    with LARGE_DATA.open(newline="", encoding="utf-8") as handle:
        return [_parse_claim_row(row) for row in csv.DictReader(handle)]


def _parse_uploaded_claims(filename: str, text: str) -> list[ClaimInput]:
    if filename.endswith(".json"):
        import json

        payload = json.loads(text)
        return [ClaimInput(**item) for item in payload]
    return [_parse_claim_row(row) for row in csv.DictReader(io.StringIO(text))]


@app.get("/")
async def root() -> RedirectResponse:
    return RedirectResponse(url="/report")


@app.get("/health")
async def health() -> dict[str, Union[str, bool, dict[str, bool]]]:
    from app.ollama_service import check_ollama_available

    return {
        "status": "ok",
        "ollama_available": await check_ollama_available(),
        "external_sources_available": external_sources_status(),
    }


@app.get("/report", response_class=HTMLResponse)
async def html_report(use_ollama: bool = True, use_external_data: bool = False) -> HTMLResponse:
    claims = await _load_sample_claims()
    result = await score_claims(claims, use_ollama=use_ollama, use_external_data=use_external_data)
    return HTMLResponse(content=render_report_html(result))


@app.get("/api/sample-claims", response_model=list[ClaimInput])
async def get_sample_claims() -> list[ClaimInput]:
    return await _load_sample_claims()


@app.post("/api/score/sample", response_model=ScoreResponse)
async def score_sample(use_ollama: bool = True, use_external_data: bool = False) -> ScoreResponse:
    return await score_claims(
        await _load_sample_claims(),
        use_ollama=use_ollama,
        use_external_data=use_external_data,
    )


@app.post("/api/score/large", response_model=ScoreResponse)
async def score_large(use_ollama: bool = False, use_external_data: bool = False) -> ScoreResponse:
    return await score_claims(
        await _load_large_claims(),
        use_ollama=use_ollama,
        use_external_data=use_external_data,
    )


@app.post("/api/score", response_model=ScoreResponse)
async def score_payload(
    claims: list[ClaimInput],
    use_ollama: bool = True,
    use_external_data: bool = False,
) -> ScoreResponse:
    if not claims:
        raise HTTPException(status_code=400, detail="At least one claim is required")
    return await score_claims(claims, use_ollama=use_ollama, use_external_data=use_external_data)


@app.post("/api/score/upload", response_model=ScoreResponse)
async def score_upload(
    file: UploadFile = File(...),
    use_ollama: bool = True,
    use_external_data: bool = False,
) -> ScoreResponse:
    text = (await file.read()).decode("utf-8")
    claims = _parse_uploaded_claims(file.filename or "upload.csv", text)
    if not claims:
        raise HTTPException(status_code=400, detail="No claims found in uploaded file")
    return await score_claims(claims, use_ollama=use_ollama, use_external_data=use_external_data)


@app.post("/api/v1/claims/score", response_model=ScoredClaim, tags=["Integration"])
async def score_single_claim(
    claim: ClaimInput,
    use_ollama: bool = True,
    use_external_data: bool = False,
) -> ScoredClaim:
    result = await score_claims([claim], use_ollama=use_ollama, use_external_data=use_external_data)
    return result.claims[0]


@app.post("/api/v1/claims/score/batch", response_model=ScoreResponse, tags=["Integration"])
async def score_batch_claims(
    claims: list[ClaimInput],
    use_ollama: bool = True,
    use_external_data: bool = False,
) -> ScoreResponse:
    if not claims:
        raise HTTPException(status_code=400, detail="At least one claim is required")
    return await score_claims(claims, use_ollama=use_ollama, use_external_data=use_external_data)


@app.get("/api/v1/claims/sample/score", response_model=ScoreResponse, tags=["Integration"])
async def score_sample_v1(use_ollama: bool = True, use_external_data: bool = False) -> ScoreResponse:
    return await score_claims(
        await _load_sample_claims(),
        use_ollama=use_ollama,
        use_external_data=use_external_data,
    )


@app.get("/api/v1/geo/heatmap", response_model=ScoreResponse, tags=["Integration"])
async def heatmap_from_sample(use_ollama: bool = False, use_external_data: bool = False) -> ScoreResponse:
    return await score_claims(
        await _load_sample_claims(),
        use_ollama=use_ollama,
        use_external_data=use_external_data,
    )
