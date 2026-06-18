# Green Claims Scorer

Hackathon MVP for **Sustainability Impact Scoring of Insurance Claims** — a carbon triage tool for claims handlers.

## Stack

- **Backend:** FastAPI
- **AI:** Ollama (optional — rule-based fallback always available)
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

- **HIGH** carbon assets: base score 10–30 (midpoint 22)
- **MEDIUM**: base 40–45 (midpoint 42)
- **LOW**: base 70–100 (midpoint 85)
- **Settlement:** Repair < Replace < Write-off (write-off = highest substitution opportunity)
- **Claim value:** higher-value claims increase sustainability leverage priority
- **Motor:** fuel type, vehicle age, and mileage adjust the score

## Quick start

### Backend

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

Show portfolio summary, postcode heatmap, and top-3 explainability factors.

### The Future (production-ready data)
- DVLA / vehicle registry (exact fuel type, age, mileage)
- EPC and building asset data
- Supplier-specific embodied carbon factors
- Claims outcome feedback loop

## REST API (integration)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/claims/score` | Score a single claim |
| POST | `/api/v1/claims/score/batch` | Score multiple claims |
| GET | `/api/v1/claims/sample/score` | Score bundled sample dataset |
| GET | `/api/v1/geo/heatmap` | Sample scores + postcode heatmap |

Legacy endpoints remain at `/api/score`, `/api/score/upload`, etc.

## Judging criteria alignment

| Criteria | Weight | How we address it |
|----------|--------|-------------------|
| Impact | 40% | Flags 5 high-carbon claims, quantifies CO₂ reduction % and kg savings |
| Innovation | 25% | Motor-aware scoring, settlement CO₂ modelling, sector-specific alternatives |
| User experience | 20% | Handler-ready cards, heatmap, explainability — no training needed |
| Tech execution | 15% | Reliable sample scoring, REST API, rules fallback if Ollama offline |

## Sample data

`backend/data/sample_claims.csv` — 10 claims (C001–C010) with motor fields where applicable.

## Ollama (optional)

```bash
brew install ollama
ollama pull llama3.2
ollama serve
```

If Ollama is unavailable, classification falls back to deterministic rules.
