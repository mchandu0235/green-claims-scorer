import csv
import io
from pathlib import Path
from typing import Optional, Union

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, RedirectResponse

from app.claim_validation import merge_validation, validate_claims_before, validate_scores_after
from app.import_service import fetch_claims_from_url
from app.models import ClaimInput, ImportFromApiRequest, ScoreResponse, ScoredClaim
from app.report_html import render_report_html
from app.scoring_service import score_claims

SAMPLE_DATA = Path(__file__).resolve().parents[1] / "data" / "sample_claims.csv"
RANDOM_DATA = Path(__file__).resolve().parents[1] / "data" / "random_claims.csv"
UPLOAD_SAMPLE_DATA = Path(__file__).resolve().parents[1] / "data" / "upload_sample_claims.csv"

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


def _load_csv_claims(path: Path) -> list[ClaimInput]:
    if not path.exists():
        raise HTTPException(status_code=404, detail=f"Dataset not found: {path.name}")
    with path.open(newline="", encoding="utf-8") as handle:
        return [_parse_claim_row(row) for row in csv.DictReader(handle)]


async def _load_sample_claims() -> list[ClaimInput]:
    return _load_csv_claims(SAMPLE_DATA)


async def _load_random_claims() -> list[ClaimInput]:
    return _load_csv_claims(RANDOM_DATA)


def _parse_uploaded_claims(filename: str, text: str) -> list[ClaimInput]:
    if filename.endswith(".json"):
        import json

        payload = json.loads(text)
        return [ClaimInput(**item) for item in payload]
    return [_parse_claim_row(row) for row in csv.DictReader(io.StringIO(text))]


async def _score_with_validation(claims: list[ClaimInput]) -> ScoreResponse:
    before = validate_claims_before(claims)
    if not before.passed:
        raise HTTPException(
            status_code=422,
            detail={
                "message": "Claim validation failed before scoring",
                "validation": before.model_dump(),
            },
        )

    result = await score_claims(claims)
    after = validate_scores_after(result)
    result.validation = merge_validation(before, after)
    return result


@app.get("/")
async def root() -> RedirectResponse:
    return RedirectResponse(url="/report")


@app.get("/health")
async def health() -> dict[str, Union[str, bool]]:
    from app.ollama_service import check_ollama_available

    return {
        "status": "ok",
        "ollama_available": await check_ollama_available(),
        "random_dataset_available": RANDOM_DATA.exists(),
    }


@app.get("/report", response_class=HTMLResponse)
async def html_report() -> HTMLResponse:
    claims = await _load_sample_claims()
    result = await _score_with_validation(claims)
    return HTMLResponse(content=render_report_html(result))


@app.get("/api/sample-claims", response_model=list[ClaimInput])
async def get_sample_claims() -> list[ClaimInput]:
    return await _load_sample_claims()


@app.post("/api/score/sample", response_model=ScoreResponse)
async def score_sample() -> ScoreResponse:
    return await _score_with_validation(await _load_sample_claims())


@app.post("/api/score/random", response_model=ScoreResponse)
async def score_random() -> ScoreResponse:
    return await _score_with_validation(await _load_random_claims())


@app.post("/api/score", response_model=ScoreResponse)
async def score_payload(claims: list[ClaimInput]) -> ScoreResponse:
    if not claims:
        raise HTTPException(status_code=400, detail="At least one claim is required")
    return await _score_with_validation(claims)


@app.post("/api/score/upload", response_model=ScoreResponse)
async def score_upload(file: UploadFile = File(...)) -> ScoreResponse:
    text = (await file.read()).decode("utf-8")
    try:
        claims = _parse_uploaded_claims(file.filename or "upload.csv", text)
    except (ValueError, TypeError, KeyError) as exc:
        raise HTTPException(status_code=400, detail=f"Invalid file format: {exc}") from exc
    if not claims:
        raise HTTPException(status_code=400, detail="No claims found in uploaded file")
    return await _score_with_validation(claims)


@app.post("/api/score/import", response_model=ScoreResponse)
async def score_import_from_api(body: ImportFromApiRequest) -> ScoreResponse:
    try:
        claims = await fetch_claims_from_url(body.url, body.api_token)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if not claims:
        raise HTTPException(status_code=400, detail="No claims found at URL")
    return await _score_with_validation(claims)


@app.get("/api/demo/claims", response_model=list[ClaimInput], tags=["Demo"])
async def demo_claims_feed() -> list[ClaimInput]:
    """Demo external feed — use this URL in Import from API to test without a third-party system."""
    if UPLOAD_SAMPLE_DATA.exists():
        return _load_csv_claims(UPLOAD_SAMPLE_DATA)
    return await _load_sample_claims()


@app.post("/api/v1/claims/score", response_model=ScoredClaim, tags=["Integration"])
async def score_single_claim(claim: ClaimInput) -> ScoredClaim:
    result = await _score_with_validation([claim])
    return result.claims[0]


@app.post("/api/v1/claims/score/batch", response_model=ScoreResponse, tags=["Integration"])
async def score_batch_claims(claims: list[ClaimInput]) -> ScoreResponse:
    if not claims:
        raise HTTPException(status_code=400, detail="At least one claim is required")
    return await _score_with_validation(claims)


@app.post("/api/v1/claims/import/score", response_model=ScoreResponse, tags=["Integration"])
async def score_import_from_api_v1(body: ImportFromApiRequest) -> ScoreResponse:
    return await score_import_from_api(body)


@app.get("/api/v1/claims/sample/score", response_model=ScoreResponse, tags=["Integration"])
async def score_sample_v1() -> ScoreResponse:
    return await _score_with_validation(await _load_sample_claims())


@app.get("/api/v1/geo/heatmap", response_model=ScoreResponse, tags=["Integration"])
async def heatmap_from_sample() -> ScoreResponse:
    return await _score_with_validation(await _load_sample_claims())
