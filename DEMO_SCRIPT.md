# Green Claims Scorer — Demo Script

A single guide for **live demos**, **team handover**, and **judge Q&A**.  
Covers **what we built**, **how the score engine works**, and **what makes it production-ready**.

---

## Before you start (2 minutes)

```bash
cd ~/green-claims-scorer
./scripts/start-demo.sh
```

Open **http://localhost:5173**

| Check | You should see |
|-------|----------------|
| Top-right badge | **API ready** |
| Main screen | “Ready to triage your portfolio” |
| Click once | **Load sample data** |

**Backup links:** API docs http://127.0.0.1:8000/docs · Slides `presentation/outputs/green-claims-hackathon/presentation.html`

---

## The idea in one sentence

**We help claims handlers see the carbon impact of their settlement choice — repair, replace, or write-off — and suggest a greener option in plain English.**

---

# Part 1 — What we built

Use this section when someone asks: *“What did the team deliver?”*

### Problem we solved

Motor and heating claims (petrol/diesel vehicles, gas/oil boilers, gas HVAC) are **high volume and high emission**. Handlers choose repair, replace, or write-off using cost and policy — **not carbon**. We surface carbon at the moment of decision.

### Who it is for

| User | What they get |
|------|----------------|
| **Claims handler** | 3-step claim card — what to offer, CO₂ comparison, why this score |
| **Sustainability team** | Portfolio CO₂ savings, heatmap by postcode, triage queue |
| **Integration team** | Versioned REST API — same JSON the dashboard uses |

### What we delivered (hackathon MVP)

| Area | What we built |
|------|----------------|
| **Command Center UI** | Hero metrics → UK heatmap → claim queue. Map click filters by postcode. Two themes: Command (default) and Forest. |
| **Handler claim cards** | Flagged-for-triage banner, Step 1 greener offer, Step 2 settlement CO₂ bars, Step 3 score + top 3 factors, claim snapshot |
| **Score engine** | Classify carbon → planet score (0–100) → CO₂ modelling → greener alternatives → explainability |
| **Backend API** | FastAPI with validation, OpenAPI docs, `/api/v1/*` integration routes |
| **AI layer** | Ollama + Llama 3.2 for classify/score when running; Python rules always for CO₂, alternatives, explanations |
| **Data inputs** | Load sample (10 claims), upload CSV/JSON, import from API URL |
| **Documentation** | Demo script, Q&A, HLD diagrams, backend guide, score engine internals |
| **Presentation** | 10-slide HTML deck + architecture SVGs + flow diagram |

### Architecture (three layers)

| Layer | Technology | Role |
|-------|------------|------|
| **Presentation** | React dashboard | Map, metrics, handler workflow |
| **Application** | FastAPI | REST API, validation, scoring orchestration |
| **Intelligence** | Ollama + Python rules | Classify, score, CO₂, alternatives, explain |

Diagram: `presentation/outputs/green-claims-hackathon/architecture-layers.svg`

### Sample claims in the demo

| ID | What it is | Greener option to mention |
|----|------------|---------------------------|
| **C001** | Petrol car write-off | EV voucher (~3,200 kg CO₂/yr) |
| **C003** | Gas boiler repair | Heat pump grant |
| **C006** | Diesel van replace | Electric van upgrade |
| **C008** | Oil boiler write-off | Heat pump conversion |
| **C010** | Gas HVAC repair | Electric HVAC retrofit |

---

# Part 2 — How the score engine works

Use this section when someone asks: *“How does scoring work internally?”*

### Plain English (30 seconds)

> “For every claim we **classify** the asset as high, medium, or low carbon. Then we **calculate a planet score** from that category plus settlement type, claim value, and motor details. We **model CO₂** for repair vs replace vs write-off, **suggest greener options**, and **explain the top three reasons** in plain English. Ollama can help classify and score when it’s running; rules always handle CO₂, alternatives, and explanations.”

### Internal pipeline (one claim)

```
Claim in
  → Validate fields
  → Classify: HIGH | MEDIUM | LOW  (Ollama → fallback rules)
  → Rule score: base + settlement + £ value + motor  → 0–100
  → Optional: Ollama overrides final score
  → CO₂ bars (repair / replace / write-off)
  → Greener alternatives
  → Top 3 explainability factors
  → JSON out (ScoredClaim)
```

Diagram: `presentation/outputs/green-claims-hackathon/hld-flow-diagram.svg`

### Phase A — Classification

| Path | How | Output |
|------|-----|--------|
| **Ollama** (if running) | Prompt with asset + settlement → HIGH/MEDIUM/LOW | `classification_source: "ollama"` |
| **Rules fallback** | Keyword match on asset type (petrol, diesel, gas boiler, heat pump, etc.) | `classification_source: "rules"` |

### Phase B — Planet score (rules formula)

```
green_score = clamp(0, 100,
    CATEGORY_BASE[HIGH=22 | MEDIUM=42 | LOW=85]
  + settlement_adj   (repair −8, replace −2, write-off +6, rebuild −4)
  + value_adj        (£≥100k −5, £≥15k −3, £≥5k 0, else +2)
  + motor_adj        (fuel, age, mileage)
)
```

**Optional:** If Ollama is up and returns a valid 0–100 integer, it **replaces** the rule score → `score_source: "ollama"`.

**Separate metric:** `sustainability_leverage` (0–100) ranks **triage priority** — carbon × settlement × claim value. Not the same as planet score.

### Worked example — C001 (petrol car, write-off, £12.5k, 8 yrs, 92k miles)

| Step | Effect | Running total |
|------|--------|---------------|
| Category HIGH (petrol) | Base | **22** |
| Write-off | +6 | **28** |
| Value £12,500 | 0 | **28** |
| Petrol fuel | −4 | **24** |
| Age 8 years | −3 | **21** |
| Mileage 92,000 | −3 | **18** |

**Result:** ~**18/100** → flagged for triage in the UI.

### What is always rules (never AI)

| Output | Why rules |
|--------|-----------|
| CO₂ settlement bars | Deterministic, auditable kg CO₂e |
| Greener alternatives | Curated product catalogue (EV voucher, heat pump, etc.) |
| Top 3 score factors | Plain-English explainability with point deltas |
| Portfolio summary & heatmap | Aggregated maths |

### Backend + Ollama wiring

```
Frontend  →  FastAPI :8000  →  Ollama :11434 (optional)
                  ↓
             Rules engine (always)
```

Frontend **never** calls Ollama. Health: `GET /health` → `ollama_available`.

**Deep dive:** [PLANET_SCORE.md](./PLANET_SCORE.md) — formula + examples for every category and all 10 demo claims.

---

# Part 3 — What makes it production-ready

Use this section when someone asks: *“Is this just a demo, or can it go live?”*

### One-liner for judges

> “The **MVP proves the handler workflow and scoring brain**. Production adds auth, live data feeds, and platform connectors — but the **API contract and score engine stay the same**.”

### Already production-shaped (what we did right)

| Capability | Status | Why it matters |
|------------|--------|----------------|
| **Versioned REST API** | Done | `POST /api/v1/claims/score` and batch — same JSON as the UI |
| **Stable data contract** | Done | `ClaimInput` in → `ScoredClaim` out — Pydantic models, OpenAPI at `/docs` |
| **Stateless scorer** | Done | No DB required per request — scales behind a load balancer |
| **Input validation** | Done | Pre-score and post-score checks; 422 on bad data |
| **Audit trail** | Done | `classification_source` and `score_source` tag AI vs rules |
| **Explainability** | Done | Top 3 factors with point deltas for governance |
| **Batch path** | Done | `POST /api/v1/claims/score/batch` for overnight MIS jobs |
| **Import path** | Done | `POST /api/v1/claims/import/score` — fetch claims from external URL |
| **Three-layer architecture** | Done | UI, API, and intelligence separated — swap layers independently |
| **Enrichment hooks** | Stubbed | Postcodes.io, Carbon Intensity, EPC clients in codebase |

### Production integration pattern

```
Claims platform (Guidewire / custom)
        │
        ▼  POST /api/v1/claims/score  (+ Bearer token)
   Green Claims Scorer API
        │
        ▼  JSON: score, alternatives, CO₂, factors
   Scores table / handler UI / sustainability dashboard
```

**Adapter owns:** field mapping, auth token, cache by `claim_id`, retry.  
**Scorer owns:** classify, score, explain — stays stateless.

### Example production request

```http
POST /api/v1/claims/score
Content-Type: application/json
Authorization: Bearer <api-key>

{
  "claim_id": "CLM-2026-88421",
  "asset_type": "Petrol Car (2.0L)",
  "repair_cost": 12500,
  "settlement_type": "Write-off",
  "location": "London, SE1",
  "vehicle_age_years": 8,
  "mileage": 92000,
  "fuel_type": "petrol"
}
```

### MVP vs production (honest gap analysis)

| Area | MVP (today) | Production target |
|------|-------------|-------------------|
| **UI** | Local Vite dev server | Static host or embed in insurer portal |
| **API** | Single FastAPI process | Container + load balancer |
| **Auth** | Open on localhost | Bearer API key / OAuth2 on `/api/v1/*` |
| **Data in** | Sample CSV + upload demo | Claims platform JSON only — no CSV |
| **AI** | Local Ollama | Private hosted LLM (Azure OpenAI, etc.) |
| **Enrichment** | Optional / stub | DVLA, EPC, live grid carbon, supplier factors |
| **Storage** | Stateless | Scores table + claim cache |
| **Observability** | `/health` | Metrics, audit log, score-source dashboard |
| **Governance** | Source tags on response | Rules-only mode or structured AI rationale |

### What production adds (not rebuilt)

1. **Auth** — gate `/api/v1/*` with API keys or OAuth2  
2. **Live data** — DVLA (fuel, age, mileage), EPC (heating type), embodied carbon from suppliers  
3. **Platform connector** — Guidewire or claims adapter; event-driven: claim updated → score → write back  
4. **Enterprise AI** — replace local Ollama with hosted model; same prompt pattern  
5. **Ops** — rate limiting, logging, SLA monitoring  

**The score engine, API shape, and handler card workflow do not change.**

### Event-driven production flow (optional talking point)

```
Claim updated in platform
  → Queue worker
  → Enrich (DVLA / EPC / postcode)
  → POST /api/v1/claims/score
  → Write score + alternatives to scores table
  → Handler sees result in triage UI
```

---

# Part 4 — 5-minute live demo

Run this on screen while referring to Parts 1–3 if questions come up.

### 1. The problem (~45 sec)

**Say:**
> “When a handler settles a motor or heating claim, they see cost and policy — but not carbon. **Green Claims Scorer** makes that visible at the moment of decision.”

**Show:** Empty screen → **Load sample data**.

---

### 2. Portfolio view (~30 sec)

**Say:**
> “Ten sample UK claims. The dashboard shows CO₂ reduction potential, high-impact count, and average planet score — no spreadsheet.”

**Point at:** CO₂ reduction · High impact · Avg score (hero strip).

---

### 3. Map view (~45 sec)

**Say:**
> “Carbon risk clusters by postcode. Click a region to filter the queue.”

**Do:** Click map region → show filtered queue → **Clear**.

---

### 4. One claim walkthrough (~90 sec) — heart of the demo

**Do:** Expand **C001** (petrol car write-off).

| What you see | What to say |
|--------------|-------------|
| **Flagged for triage** | “High carbon — recommend a greener path.” |
| **Step 1 — What to offer** | “EV voucher — ~3,200 kg CO₂ per year saved.” |
| **Step 2 — Compare settlements** | “Repair keeps petrol running. Write-off opens EV substitution.” |
| **Step 3 — Why this score** | “Explained in plain English — fuel, settlement, value. Score ~18/100.” |
| **Claim snapshot** | “Location, cost, settlement — facts in one place.” |

**Optional:** **C003** (gas boiler) or **C010** (gas HVAC) for heating.

---

### 5. Architecture + production (~45 sec)

**Say:**
> “Three layers: dashboard, FastAPI API, score engine with rules and optional AI. Same API a claims platform would call in production — we showed the handler workflow; production adds auth and live vehicle data, not a new product.”

**Show if asked:** `presentation.html` slides 4 & 6, or http://127.0.0.1:8000/docs

---

### 6. Closing (~30 sec)

**Say:**
> “We built a working carbon triage tool for motor and heating claims — portfolio view, map, handler cards, and a production-shaped REST API. The score engine classifies, scores, models CO₂, and explains every claim. Ready to plug into a claims platform when auth and live data are added.”

---

# Quick reference — judge questions

| Question | Where to answer |
|----------|-----------------|
| What did you build? | **Part 1** |
| How does the score engine work? | **Part 2** (+ C001 example) |
| Is it production-ready? | **Part 3** (already done vs gaps) |
| Is AI trained on our data? | **No** — Llama 3.2 + rules |
| Can it plug into Guidewire? | **Yes** — REST adapter to `/api/v1/claims/score` |
| How is CO₂ calculated? | UK baselines × settlement multipliers — rules in `co2_estimates.py` |

Full Q&A: **[Q&A.md](./Q&A.md)**

---

# Demo day checklist

- [ ] Run `./scripts/start-demo.sh`
- [ ] Badge shows **API ready**
- [ ] Practice: Load sample → expand **C001**
- [ ] Practice: one map click + **Clear**
- [ ] Know one heating example (**C003** or **C010**)
- [ ] Skim **Part 2** (C001 score walkthrough)
- [ ] Skim **Part 3** (production one-liner + gap table)
- [ ] Slides open: `presentation.html`

---

# Related docs

| Doc | Use |
|-----|-----|
| [PLANET_SCORE.md](./PLANET_SCORE.md) | Planet score formula — category examples (HIGH/MED/LOW) |
| [SCORE_ENGINE.md](./SCORE_ENGINE.md) | Full formulas, tables, FAQ |
| Score Engine HLD PPT | `presentation/outputs/green-claims-hackathon/score-engine-hld.pptx` |
| Score Engine HTML deck | `presentation/outputs/green-claims-hackathon/score-engine-presentation.html` |
| [BACKEND.md](./BACKEND.md) | API routes, Ollama setup, file map |
| [HLD.md](./HLD.md) | Architecture + MVP vs production deployment |
| [Q&A.md](./Q&A.md) | Extended judge prep |
| [DEMO.md](./DEMO.md) | 3-minute quick version |
| [README.md](./README.md) | Setup and API reference |
