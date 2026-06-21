# Backend & Ollama — Team Guide

How the **FastAPI backend** and **Ollama (AI)** work together in Green Claims Scorer.  
Written for developers, data engineers, and non-technical team members who need a clear picture.

---

## 1. Overview

| Piece | What it is | Simple role |
|-------|------------|-------------|
| **Backend** | Python **FastAPI** app in `backend/app/` | Receives claims, runs scoring, returns JSON |
| **Ollama** | Local AI server running **Llama 3.2** | Helps classify assets and suggest green scores |
| **Rules engine** | Python logic in `classifier.py`, `scoring.py`, `motor.py` | Always available — consistent maths and explainability |
| **Frontend** | React dashboard | Calls the backend API — does not talk to Ollama directly |

**Important:** The frontend never calls Ollama. Only the backend does.

---

## 2. How backend and Ollama work together

```
┌─────────────┐     HTTP      ┌──────────────────────────────────────┐
│   Frontend  │ ────────────► │           FastAPI Backend             │
│  (React)    │ ◄──────────── │  main.py → scoring_service.py → ...    │
└─────────────┘   JSON        └──────────────┬───────────────────────────┘
                                             │
                              ┌──────────────┼──────────────┐
                              │              │              │
                              ▼              ▼              ▼
                        ┌──────────┐  ┌──────────┐  ┌─────────────┐
                        │  Ollama  │  │  Rules   │  │ CO2 / Geo / │
                        │ Llama3.2 │  │  engine  │  │ Alternatives│
                        │ :11434   │  │ (Python) │  │  (Python)   │
                        └──────────┘  └──────────┘  └─────────────┘
```

### In plain English

1. User loads claims in the dashboard (or a platform sends JSON to the API).
2. Backend **validates** each claim.
3. Backend asks **Ollama**: “Is this asset HIGH, MEDIUM, or LOW carbon?”
4. If Ollama responds, that category is used. If not, **rules** decide the category.
5. Backend calculates a **planet score** (rules first, then optionally Ollama’s number).
6. Backend adds **CO₂ comparisons**, **greener alternatives**, and **explainability** (always from rules).
7. Backend returns one JSON response to the frontend.

---

## 3. Scoring pipeline (one claim)

This runs inside `scoring_service.py` for **each claim** in the request.

| Step | Module | What happens |
|------|--------|--------------|
| **1. Check Ollama** | `ollama_service.check_ollama_available()` | GET `http://127.0.0.1:11434/api/tags` — is the AI server running? |
| **2. Classify asset** | `ollama_service.classify_asset()` | HIGH / MEDIUM / LOW carbon category |
| **3. Suggest alternatives** | `alternatives.py` | EV voucher, heat pump grant, etc. (rules — not AI) |
| **4. Rule-based score** | `scoring.compute_green_score()` | Base score + settlement + value + motor adjustments |
| **5. AI score (optional)** | `ollama_service.score_with_ollama()` | Integer 0–100; replaces rule score if valid |
| **6. CO₂ modelling** | `co2_estimates.py` | Repair / replace / write-off comparison bars |
| **7. Explainability** | `scoring.build_score_factors()` | Top 3 human-readable factors (rules — not AI) |
| **8. Build response** | `models.ScoredClaim` | Full claim object with sources tagged |

After all claims are scored, the backend builds **portfolio summary** and **UK heatmap** data.

> **Deep dive:** For internal formulas, adjustment tables, worked examples, and AI vs rules behaviour, see **[SCORE_ENGINE.md](./SCORE_ENGINE.md)**.

---

## 4. Ollama — detailed behaviour

### What Ollama is

- **Ollama** is a local app that runs large language models on your machine.
- We use model **`llama3.2`** (configurable).
- Default URL: **`http://127.0.0.1:11434`**

### Two Ollama calls per claim (when available)

#### A. Classification

**File:** `ollama_service.classify_with_ollama()`

**Prompt (simplified):**
> Classify this insurance asset as HIGH, MEDIUM, or LOW carbon.  
> Asset: Petrol Car. Settlement: Write-off.

**Expected reply:** one word — `HIGH`, `MEDIUM`, or `LOW`

**Parsing:** `parse_ollama_category()` finds the category in the text.

**If it fails:** falls back to `classify_asset_rule_based()` in `classifier.py`.

---

#### B. Green score

**File:** `ollama_service.score_with_ollama()`

**Prompt (simplified):**
> Score this claim 0–100 for sustainability. Lower = worse for planet.  
> Category, asset, settlement, cost, fuel, age, mileage…

**Expected reply:** one integer between 0 and 100

**Parsing:** `parse_ollama_score()` extracts the first valid number.

**If it fails:** keeps the **rule-based score** from `compute_green_score()`.

---

### Ollama settings

| Setting | Default | Purpose |
|---------|---------|---------|
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Where Ollama listens |
| `OLLAMA_MODEL` | `llama3.2` | Model name for `/api/generate` |
| Temperature | `0.1` | Low randomness — more consistent answers |
| Timeout (health) | 2 seconds | Quick check if Ollama is up |
| Timeout (generate) | 30 seconds | Per classification / score call |

### How to run Ollama locally

```bash
brew install ollama          # macOS
ollama pull llama3.2
ollama serve                 # keeps running in background
```

Verify:

```bash
curl http://127.0.0.1:11434/api/tags
```

Backend health check:

```bash
curl http://127.0.0.1:8000/health
# "ollama_available": true or false
```

---

## 5. Rules engine — what always runs

Even when Ollama works, these parts are **always Python rules** (predictable, testable):

| Module | Responsibility |
|--------|----------------|
| **`classifier.py`** | Keyword patterns for HIGH/MEDIUM/LOW (petrol, diesel, gas boiler, heat pump, etc.) |
| **`scoring.py`** | Planet score maths, settlement adjustments, value bands, explainability text |
| **`motor.py`** | Extra adjustments for fuel type, vehicle age, mileage |
| **`alternatives.py`** | Greener option catalogue (EV voucher, heat pump, electric HVAC…) |
| **`co2_estimates.py`** | kg CO₂e baselines and repair/replace/write-off multipliers |
| **`geo.py`** | Postcode areas and heatmap aggregation |
| **`claim_validation.py`** | Validate input before scoring and output after scoring |

### Rule-based classification examples

| Asset type contains | Category |
|---------------------|----------|
| petrol, diesel, gas boiler, oil-fired, gas HVAC | **HIGH** |
| electric vehicle, EV, heat pump, solar | **LOW** |
| hybrid, commercial property | **MEDIUM** |
| (no match) | **MEDIUM** (default) |

### Rule-based green score (simplified)

```
Start from category base:  HIGH ≈ 22,  MEDIUM ≈ 42,  LOW ≈ 85
+ settlement adjustment:   repair −8, replace −2, write-off +6
+ claim value band:        high-value claims score lower (more leverage)
+ motor adjustments:       petrol/diesel/age/mileage
= clamp to 0–100
```

Full logic: `backend/app/scoring.py`

---

## 6. Who decides what? (AI vs rules)

| Output | Primary source | Fallback |
|--------|----------------|----------|
| Carbon category (HIGH/MED/LOW) | Ollama (if up) | Rules (`classifier.py`) |
| Planet score (0–100) | Ollama (if up and valid number) | Rules (`scoring.py`) |
| Greener alternatives | Rules only | — |
| CO₂ settlement bars | Rules only | — |
| Top 3 explainability factors | Rules only | — |
| Portfolio summary & heatmap | Rules only | — |

Each scored claim records:

- **`classification_source`**: `"ollama"` or `"rules"`
- **`score_source`**: `"ollama"` or `"rules"`

Useful for audit and debugging.

---

## 7. API layer (FastAPI)

**Entry point:** `backend/app/main.py`

### Request flow

```
HTTP request
    → parse body (ClaimInput or file upload)
    → validate_claims_before()
    → score_claims()          ← scoring pipeline
    → validate_scores_after()
    → return ScoreResponse JSON
```

### Main endpoints

| Method | Path | Use |
|--------|------|-----|
| GET | `/health` | API up? Ollama up? |
| POST | `/api/score/sample` | Score 10 demo claims (used by dashboard) |
| POST | `/api/score/upload` | Upload CSV or JSON file |
| POST | `/api/score/import` | Fetch claims from external URL |
| POST | `/api/v1/claims/score` | **Production:** score one claim |
| POST | `/api/v1/claims/score/batch` | **Production:** score many claims |
| GET | `/api/v1/claims/sample/score` | Sample portfolio + heatmap |
| GET | `/api/v1/geo/heatmap` | Same as sample score (heatmap data) |
| GET | `/docs` | Swagger UI — interactive API docs |

Legacy routes under `/api/score/*` remain for the demo UI.

---

## 8. Data contracts

### Input — `ClaimInput`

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

Motor fields are optional.

### Output — `ScoredClaim` (per claim)

Key fields the frontend uses:

| Field | Meaning |
|-------|---------|
| `carbon_category` | HIGH / MEDIUM / LOW |
| `green_score` | 0–100 (100 = best for planet) |
| `is_high_carbon` | `true` if category is HIGH |
| `greener_alternatives` | What to offer the customer |
| `settlement_co2_options` | Repair / replace / write-off CO₂ bars |
| `score_factors` | Top 3 explainability lines |
| `classification_source` | `ollama` or `rules` |
| `score_source` | `ollama` or `rules` |

Full schema: `backend/app/models.py` or http://127.0.0.1:8000/docs

---

## 9. File map (who owns what)

| File | Owner / topic | Description |
|------|---------------|-------------|
| `main.py` | **API team** | Routes, CORS, CSV/JSON upload, validation wrapper |
| `scoring_service.py` | **Core orchestration** | Loops claims, wires all modules together |
| `ollama_service.py` | **AI / platform** | Ollama health, classify, score prompts |
| `classifier.py` | **Data / rules** | Rule-based carbon category |
| `scoring.py` | **Data / rules** | Green score maths + explainability factors |
| `motor.py` | **Data / rules** | Motor claim detection and adjustments |
| `alternatives.py` | **Product / SME** | Greener alternative catalogue |
| `co2_estimates.py` | **Sustainability** | CO₂ baselines and settlement modelling |
| `geo.py` | **Data** | Postcode extraction, heatmap regions |
| `claim_validation.py` | **QA** | Pre/post scoring validation |
| `models.py` | **Integration** | Pydantic schemas — API contract |
| `report_html.py` | **Reporting** | Static HTML report at `/report` |

---

## 10. Running locally (developers)

### One command (backend + frontend)

```bash
cd ~/green-claims-scorer
./scripts/start-demo.sh
```

### Backend only

```bash
cd ~/green-claims-scorer/backend
source .venv/bin/activate
pip install -r requirements.txt   # first time
uvicorn app.main:app --reload --port 8000
```

### With Ollama (recommended for full AI path)

Terminal 1: `ollama serve`  
Terminal 2: backend (above)  
Terminal 3: `cd frontend && npm run dev`

### Test scoring from terminal

```bash
curl -X POST http://127.0.0.1:8000/api/v1/claims/score \
  -H "Content-Type: application/json" \
  -d '{
    "claim_id": "C001",
    "asset_type": "Petrol Car (2.0L)",
    "repair_cost": 12500,
    "settlement_type": "Write-off",
    "location": "London, SE1",
    "fuel_type": "petrol"
  }'
```

Check `"classification_source"` and `"score_source"` in the response.

---

## 11. Troubleshooting

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| `classification_source`: always `"rules"` | Ollama not running | Start `ollama serve`, pull `llama3.2` |
| Slow first score | Ollama loading model | Wait; subsequent claims faster |
| `422` validation error | Bad claim data | Check required fields, duplicate IDs |
| Port 8000 in use | Old server still running | `kill $(lsof -t -i:8000)` |
| Frontend “Backend offline” | API not started | Run uvicorn or `start-demo.sh` |
| Score seems wrong | AI variance | Check `score_source`; rules score is in `compute_green_score` path |

---

## 12. Production notes (future)

| Topic | MVP today | Production target |
|-------|-----------|-------------------|
| Ollama | Local on laptop | Private hosted LLM (Azure OpenAI, etc.) |
| Auth | Open on localhost | Bearer API key on `/api/v1/*` |
| Storage | Stateless per request | Insurer DB + cache scores by `claim_id` |
| Enrichment | Stub in codebase | DVLA, EPC, live grid carbon APIs |
| Audit | `classification_source` / `score_source` fields | Full logging service |

The **API contract** (`ClaimInput` → `ScoredClaim`) is designed to stay stable when these change.

---

## 13. Related docs

| Doc | Audience |
|-----|----------|
| [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) | Live demo — business + mixed |
| [HLD.md](./HLD.md) | Architecture diagrams |
| [Q&A.md](./Q&A.md) | Judge / stakeholder Q&A |
| [README.md](./README.md) | Project setup overview |
