# Green Claims Scorer

Hackathon MVP for **Sustainability Impact Scoring of Insurance Claims** — a carbon triage tool for claims handlers.

## Stack

- **Backend:** FastAPI
- **AI:** Ollama (Llama 3.2) for classification and scoring, with deterministic rules for consistency
- **Frontend:** React + Vite

## Goals implemented

| Goal | Status |
|------|--------|
| CO₂ savings per settlement choice (kg CO₂e avoided) | ✅ Repair / Replace / Write-off scenarios per claim |
| Postcode-level emissions heatmap | ✅ Geographic carbon concentration map |
| REST API for platform integration | ✅ `/api/v1/claims/score` + batch + heatmap |
| Explainable AI — top 3 score factors | ✅ Per claim |
| Motor extension (age, mileage, fuel type) | ✅ Optional CSV fields + scoring adjustments |

## Scoring logic

**Green score direction:** **100 = best for the planet** (low carbon, greener settlement path). **0 = worst** (high-carbon asset, limited substitution opportunity). Petrol write-offs score low (~18); heat pumps and EVs score high (~85+).

- **HIGH** carbon assets: base score 10–30 (midpoint 22)
- **MEDIUM**: base 40–45 (midpoint 42)
- **LOW**: base 70–100 (midpoint 85)
- **Settlement:** Repair < Replace < Write-off (write-off = highest substitution opportunity)
- **Claim value:** higher-value claims increase sustainability leverage priority
- **Motor:** fuel type, vehicle age, and mileage adjust the score

## CO₂e calculation

Annual operational CO₂e baselines use **UK BEIS/GHG-style conversion factors** (embedded lookup in `co2_estimates.py` and `ghg_factors.py`) — e.g. petrol car ~4,200 kg CO₂e/yr, diesel van ~5,200, gas boiler ~3,500. Settlement multipliers model repair (100%), replace (95%), write-off (15% of baseline). Greener alternative savings come from curated substitution estimates (EV voucher, heat pump grant, etc.). The UK heatmap uses built-in postcode/city coordinates — no live external APIs required for the demo.

## UI behaviour

- **Command Center layout:** Hero strip (CO₂ savings + portfolio metrics) → UK heatmap → claim queue below.
- **Map filter:** Click a heatmap region to filter the claim queue by postcode area; **Clear** resets the filter.
- **Handler claim cards:** Expand any claim for a 3-step workflow — (1) what to offer, (2) settlement CO₂ bars, (3) score + top factors + snapshot. High-carbon claims show a **Flagged for triage** banner.
- **Themes:** **Command** (slate operational dashboard, default) and **Forest** (flat green) — toggle in the top bar.
- **Data sources:** Load sample data (10 claims), upload CSV/JSON, or import from a REST URL — no claims loaded until you choose one.
- **Empty / offline states:** Clear banner if the API is unavailable; score actions disabled when backend is down.
- **Explainability:** Top 3 factors with point deltas (e.g. `−4 pts`) and plain-English impact text.

## Authentication (production)

The MVP runs open on localhost for demos. Production integration should send:

```http
Authorization: Bearer <api-key>
```

API keys, OAuth2, or mTLS would gate `/api/v1/*` endpoints before connecting to a live claims platform.

## API example

**Request** — `POST /api/v1/claims/score`

```json
{
  "claim_id": "C001",
  "asset_type": "Petrol Car (2.0L)",
  "repair_cost": 12500,
  "settlement_type": "Write-off",
  "location": "London, SE1",
  "vehicle_age_years": 8,
  "mileage": 92000,
  "fuel_type": "petrol"
}
```

**Response** (abbreviated):

```json
{
  "claim_id": "C001",
  "carbon_category": "HIGH",
  "green_score": 18,
  "is_high_carbon": true,
  "classification_source": "ollama",
  "score_source": "ollama",
  "greener_alternatives": [
    {
      "title": "EV voucher settlement",
      "estimated_co2_savings_kg": 3200
    }
  ],
  "score_factors": [
    {
      "factor": "Asset carbon intensity",
      "impact": "Base 22/100 for HIGH carbon asset (Petrol Car) — lower scores mean worse sustainability"
    },
    {
      "factor": "Settlement pathway",
      "impact": "+6 pts: Write-off — write-off opens the largest greener substitution opportunity"
    },
    {
      "factor": "Fuel type",
      "impact": "−4 pts: Petrol engine increases tailpipe emissions profile"
    }
  ]
}
```

## REST API (integration)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/claims/score` | Score a single claim |
| POST | `/api/v1/claims/score/batch` | Score multiple claims |
| GET | `/api/v1/claims/sample/score` | Score bundled sample dataset |
| GET | `/api/v1/geo/heatmap` | Sample scores + postcode heatmap |

Legacy endpoints remain at `/api/score`, `/api/score/upload`, etc.

## Quick start

### One command (recommended)

```bash
cd ~/green-claims-scorer
./scripts/start-demo.sh
```

### Backend only

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm run dev
```

### URLs

- React dashboard: http://localhost:5173
- HTML report: http://127.0.0.1:8000/report
- API docs: http://127.0.0.1:8000/docs

## Demo script (submission)

### The Problem
We target **motor & heating claims** (petrol/diesel vehicles, gas/oil boilers, gas HVAC) — frequent, high-emission categories where settlement choices can materially cut portfolio carbon.

### The Tool
Click **Score sample dataset** and walk through 5+ claims live:
- C001 Petrol car write-off → EV voucher, 3,200 kg CO₂e
- C003 Gas boiler repair → heat pump grant
- C006 Diesel van → electric van upgrade
- C008 Oil boiler → heat pump conversion
- C010 Gas HVAC London → electric HVAC retrofit

Show portfolio hero, postcode heatmap (click to filter queue), and handler claim cards with top-3 explainability.

### The Future (production-ready data)
- DVLA / vehicle registry (exact fuel type, age, mileage)
- EPC and building asset data
- Supplier-specific embodied carbon factors
- Claims outcome feedback loop

## Judging criteria alignment

| Criteria | Weight | How we address it |
|----------|--------|-------------------|
| Impact | 40% | Flags 5 high-carbon claims, quantifies CO₂ reduction % and kg savings |
| Innovation | 25% | Motor-aware scoring, settlement CO₂ modelling, sector-specific alternatives |
| User experience | 20% | Command Center layout, handler 3-step cards, map triage, explainability |
| Tech execution | 15% | Reliable scoring, REST API, validation pipeline |

## Sample data

| File | Claims | Purpose |
|------|--------|---------|
| `backend/data/sample_claims.csv` | 10 (C001–C010) | Fixed demo set for pitches |
| `backend/data/random_claims.csv` | 30 (R001–R030) | Random UK portfolio for heatmap testing |

Regenerate random data:

```bash
python3 backend/scripts/generate_claims.py --count 30 --seed 42
```

All datasets are validated **before** scoring (required fields, duplicates) and **after** scoring (score ranges, summary consistency, heatmap totals).

## Ollama (AI scoring)

```bash
brew install ollama
ollama pull llama3.2
ollama serve
```

The app uses Ollama with Llama 3.2 for classification and scoring, backed by deterministic rules in the scoring engine.

## Documentation

| Doc | Purpose |
|-----|---------|
| [PLANET_SCORE.md](./PLANET_SCORE.md) | Planet score formula — HIGH / MEDIUM / LOW examples |
| [SCORE_ENGINE.md](./SCORE_ENGINE.md) | Planet score — internal formulas & flow |
| [BACKEND.md](./BACKEND.md) | Backend + Ollama — team guide |
| [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) | 5-minute live pitch script |
| [DEMO.md](./DEMO.md) | 3-minute checklist |
| [Q&A.md](./Q&A.md) | Judge & stakeholder Q&A |
| [HLD.md](./HLD.md) | High-level design + flow diagrams |
| [presentation.html](./presentation/outputs/green-claims-hackathon/presentation.html) | Browser slide deck (10 slides) |
| [architecture-layers.svg](./presentation/outputs/green-claims-hackathon/architecture-layers.svg) | Three-layer architecture for PowerPoint |
| [hld-flow-diagram.svg](./presentation/outputs/green-claims-hackathon/hld-flow-diagram.svg) | End-to-end flow for PowerPoint |
