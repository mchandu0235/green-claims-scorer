# Score Engine — Internal Guide

How the **planet score** (green score) is calculated inside Green Claims Scorer.  
Use this when judges, product owners, or engineers ask: *“How does the score engine work internally?”*

**Code locations:** `backend/app/scoring_service.py` (orchestrator), `scoring.py` (core maths), `motor.py` (vehicle adjustments), `classifier.py` + `ollama_service.py` (carbon category input).

---

## 1. What the score engine produces

For each claim, the engine outputs:

| Output | Range | Meaning |
|--------|-------|---------|
| **`green_score`** | 0–100 | **Planet score** — higher = better for the planet |
| **`carbon_category`** | HIGH / MEDIUM / LOW | Asset carbon intensity (feeds the score) |
| **`sustainability_leverage`** | 0–100 | **Triage priority** — how much impact if you intervene (separate formula) |
| **`score_factors`** | Top 3 lines | Human-readable “why” (built from rule components) |
| **`score_source`** | `rules` or `ollama` | Which path set the final `green_score` |

**Key distinction:** `green_score` answers *“How sustainable is this claim?”*  
`sustainability_leverage` answers *“How important is it to act on this claim?”* (carbon + settlement + £ value).

---

## 2. Internal architecture

The score engine is **not one function** — it is a pipeline with two layers:

```
                    ┌─────────────────────────────────┐
                    │     INPUT: ClaimInput           │
                    │  asset, settlement, cost,       │
                    │  location, fuel, age, mileage   │
                    └───────────────┬─────────────────┘
                                    │
                    ┌───────────────▼─────────────────┐
                    │  PHASE A — Carbon classification │
                    │  ollama_service.classify_asset() │
                    │    → HIGH | MEDIUM | LOW         │
                    └───────────────┬─────────────────┘
                                    │
          ┌─────────────────────────┼─────────────────────────┐
          │                         │                         │
          ▼                         ▼                         ▼
┌─────────────────┐    ┌─────────────────────┐    ┌──────────────────┐
│ PHASE B1        │    │ PHASE B2            │    │ PHASE B3         │
│ Rule score      │    │ AI score (optional) │    │ Leverage score   │
│ compute_green_  │    │ score_with_ollama() │    │ compute_sustain- │
│ score()         │    │ replaces B1 if OK   │    │ ability_leverage │
└────────┬────────┘    └──────────┬──────────┘    └────────┬─────────┘
         │                        │                        │
         └────────────┬───────────┘                        │
                      ▼                                    │
            ┌─────────────────┐                            │
            │ green_score     │                            │
            │ score_source    │                            │
            └────────┬────────┘                            │
                     │                                     │
                     ▼                                     ▼
            ┌─────────────────┐                 (used for triage
            │ build_score_    │                  sorting, not
            │ factors()       │                  planet score)
            │ → score_factors │
            └─────────────────┘
```

**Orchestrator:** `score_claims()` in `scoring_service.py` runs this loop for every claim.

---

## 3. Phase A — Carbon classification (input to scoring)

Before any score is computed, the asset must be classified.

### Path 1 — Ollama (when running)

- **Function:** `classify_with_ollama()` in `ollama_service.py`
- **Prompt:** asset type + settlement type → reply with one word: HIGH, MEDIUM, or LOW
- **Temperature:** 0.1 (low randomness)
- **Parse:** `parse_ollama_category()` scans response text for category keyword

### Path 2 — Rules fallback

- **Function:** `classify_asset_rule_based()` in `classifier.py`
- **Method:** Regex keyword matching on `asset_type` (case-insensitive)

| Pattern examples | Category |
|------------------|----------|
| petrol, diesel, gas boiler, oil-fired, gas HVAC | **HIGH** |
| electric vehicle, EV, heat pump, solar, wind | **LOW** |
| hybrid, commercial property, rebuild, office | **MEDIUM** |
| No match | **MEDIUM** (default) |

**Output field:** `classification_source` = `"ollama"` or `"rules"`

The category sets the **base score band** in Phase B.

---

## 4. Phase B1 — Rule-based green score (core engine)

**Function:** `compute_green_score()` in `scoring.py`

### Formula

```
green_score = clamp(0, 100,
    CATEGORY_BASE[carbon_category]
  + settlement_adjustment(settlement_type)
  + value_adjustment(repair_cost)
  + motor_score_adjustment(...)
)
```

### Step 1 — Category base score

Each carbon category starts at a fixed anchor (hackathon calibration):

| Category | Base score | Typical band |
|----------|------------|--------------|
| **HIGH** | 22 | ~10–30 after adjustments |
| **MEDIUM** | 42 | ~40–45 after adjustments |
| **LOW** | 85 | ~70–100 after adjustments |

```python
CATEGORY_BASE = {
    CarbonCategory.HIGH: 22,
    CarbonCategory.MEDIUM: 42,
    CarbonCategory.LOW: 85,
}
```

### Step 2 — Settlement adjustment

How the insurer settles the claim changes substitution opportunity:

| Settlement type | Points | Rationale |
|-----------------|--------|-----------|
| Repair | **−8** | Keeps high-carbon asset running |
| Replace | **−2** | Like-for-like replacement |
| Rebuild | **−4** | Partial rebuild, moderate impact |
| Write-off | **+6** | Opens greener substitution (EV, heat pump) |

Unknown settlement types → **0** adjustment.

### Step 3 — Claim value adjustment

Higher £ claims = more leverage to intervene, so score is nudged down (worse planet score = more attention):

| Repair cost (£) | Points |
|-----------------|--------|
| ≥ 100,000 | **−5** |
| ≥ 15,000 | **−3** |
| ≥ 5,000 | **0** |
| < 5,000 | **+2** |

Threshold constant: `VALUE_LEVERAGE_THRESHOLD = 15000`

### Step 4 — Motor adjustments (if motor claim)

**Function:** `motor_score_adjustment()` in `motor.py`

Motor claims detected by keywords: `car`, `van`, `vehicle`, `hybrid`, `motor`.

#### Fuel type

Fuel is taken from `fuel_type` field, or inferred from `asset_type` text.

| Fuel | Points | Notes |
|------|--------|-------|
| Petrol | **−4** | Tailpipe emissions |
| Diesel | **−4** | Tailpipe emissions |
| Hybrid | **−2** | Partial combustion |
| Electric | **+4** | Lower operational carbon |

#### Vehicle age (years)

| Age | Points |
|-----|--------|
| ≥ 12 | **−5** |
| ≥ 8 | **−3** |
| ≤ 3 | **+1** |
| 4–7 | **0** |

#### Mileage

| Mileage | Points |
|---------|--------|
| ≥ 120,000 | **−5** |
| ≥ 70,000 | **−3** |
| ≤ 30,000 | **+1** |
| 31,000–69,999 | **0** |

Motor adjustments **stack** (fuel + age + mileage summed).

### Step 5 — Clamp

Final rule score is clamped to **0–100**:

```python
return max(0, min(100, score))
```

---

## 5. Worked example (rules only)

**Petrol car write-off (C001):** HIGH base 22 → +6 write-off → 0 value → −10 motor = **18/100**

Full breakdown with **HIGH, MEDIUM, and LOW** examples for all 10 demo claims:

**[PLANET_SCORE.md](./PLANET_SCORE.md)**

---

## 6. Phase B2 — Ollama score override (optional)

When Ollama is available (`check_ollama_available()` → true):

1. Rule score is computed first (Phase B1).
2. **`score_with_ollama()`** sends a separate prompt with category, asset, settlement, cost, and motor fields.
3. Model must reply with **one integer 0–100**.
4. **`parse_ollama_score()`** extracts the first valid number in the response.
5. If valid → **`green_score` is replaced** and `score_source = "ollama"`.
6. If Ollama fails or returns garbage → keep rule score, `score_source = "rules"`.

### Ollama scoring prompt (summary)

```
Score insurance claims for sustainability (green score).
Reply with exactly one integer from 0 to 100.
Lower = worse sustainability / higher carbon concern.
Higher = better sustainability profile.

Carbon category: HIGH
Asset type: ...
Settlement type: ...
Repair cost (£): ...
[Fuel, age, mileage if present]

Green score:
```

**Settings:** model `llama3.2`, temperature `0.1`, timeout 30s.

### Important internal behaviour

| Field | When Ollama scores |
|-------|-------------------|
| `green_score` | **Ollama’s number** |
| `score_factors` | Still built from **rule components** (base, settlement, value, motor) |
| `score_source` | `"ollama"` |

So the UI “Why this score was given” section explains the **rule breakdown**, while the big number may come from **AI**. This is intentional for the hackathon MVP: explainability stays deterministic even when the final score is AI-assisted.

---

## 7. Phase B3 — Sustainability leverage (separate metric)

**Function:** `compute_sustainability_leverage()` in `scoring.py`

This is **not** the planet score. It ranks claims for **handler priority**.

```
leverage = carbon_weight × 55
         + settlement_weight × 25
         + value_weight × 20

clamp to 0–100
```

| Input | Weight logic |
|-------|--------------|
| **Carbon weight** | HIGH=1.0, MEDIUM=0.65, LOW=0.25 |
| **Settlement weight** | write-off=1.0, rebuild=0.85, replace=0.75, repair=0.5 |
| **Value weight** | `min(repair_cost / 100000, 1.0)` |

**Example:** HIGH carbon + write-off + £50k claim → high leverage (~80+) → surfaces at top of intervention list.

Used in portfolio summary for `top_intervention_claims` sorting.

---

## 8. Explainability engine

**Function:** `build_score_factors()` in `scoring.py`

Always returns **up to 3** `ScoreFactor` objects `{ factor, impact }`.

### Default factor order

1. **Asset carbon intensity** — base score for category + asset name  
2. **Settlement pathway** — point delta + plain-English settlement effect  
3. Third slot (priority order):
   - **Claim value leverage** — if cost ≥ £15,000  
   - Else **motor factor** (fuel / age / mileage) — if motor claim  
   - Else **portfolio score** summary line  

Additional motor or value factors fill slot 3 if needed.

Point deltas use `_fmt_delta()`: `+6 pts`, `−4 pts`, etc.

**Note:** Factors describe rule maths. They do not re-derive an Ollama score.

---

## 9. Full orchestration (per claim)

From `scoring_service.score_claims()`:

```python
# 1. Classification
category, source = await classify_asset(asset_type, settlement_type, use_ollama=...)

# 2. Supporting outputs (not score, but same pass)
alternatives = suggest_alternatives(asset_type, category)
settlement_options = build_settlement_co2_options(claim, category, greener_savings)

# 3. Rule score
rule_score = compute_green_score(category, settlement, cost, asset, fuel, age, mileage)

# 4. Optional AI override
green_score = rule_score
score_source = "rules"
if ollama_available:
    ai_score = await score_with_ollama(...)
    if ai_score is not None:
        green_score = ai_score
        score_source = "ollama"

# 5. Explainability + flags
score_factors = build_score_factors(..., green_score)
is_high_carbon = (category == HIGH)
sustainability_leverage = compute_sustainability_leverage(...)
```

CO₂ bars (`co2_estimates.py`) and greener alternatives (`alternatives.py`) run in parallel with scoring but **do not change** `green_score`.

---

## 10. What is deterministic vs non-deterministic

| Component | Deterministic? | Notes |
|-----------|----------------|-------|
| Carbon category (rules path) | Yes | Same input → same category |
| Carbon category (Ollama) | Mostly | Low temperature; small variance possible |
| Rule green score | Yes | Pure arithmetic |
| Ollama green score | Mostly | Model may vary slightly |
| Sustainability leverage | Yes | Weighted formula |
| Score factors text | Yes | Template + computed deltas |
| CO₂ settlement options | Yes | Lookup tables + multipliers |

For demos and tests, use **`score_source: "rules"`** claims or run without Ollama for fully reproducible scores.

---

## 11. Quick reference — all adjustment tables

### Category bases
| HIGH | MEDIUM | LOW |
|------|--------|-----|
| 22 | 42 | 85 |

### Settlement
| Repair | Replace | Rebuild | Write-off |
|--------|---------|---------|-----------|
| −8 | −2 | −4 | +6 |

### Claim value (£)
| ≥100k | ≥15k | ≥5k | <5k |
|-------|------|-----|-----|
| −5 | −3 | 0 | +2 |

### Motor fuel
| Petrol/Diesel | Hybrid | Electric |
|---------------|--------|----------|
| −4 | −2 | +4 |

### Motor age (years)
| ≥12 | ≥8 | ≤3 |
|-----|-----|-----|
| −5 | −3 | +1 |

### Motor mileage
| ≥120k | ≥70k | ≤30k |
|-------|------|------|
| −5 | −3 | +1 |

---

## 12. How to verify internally

### API — inspect one claim

```bash
curl -s -X POST http://127.0.0.1:8000/api/v1/claims/score \
  -H "Content-Type: application/json" \
  -d '{
    "claim_id": "TEST",
    "asset_type": "Petrol Car (2.0L)",
    "repair_cost": 12500,
    "settlement_type": "Write-off",
    "location": "London, SE1",
    "vehicle_age_years": 8,
    "mileage": 92000,
    "fuel_type": "petrol"
  }' | python3 -m json.tool
```

Check:
- `green_score`
- `carbon_category`
- `score_source` / `classification_source`
- `score_factors` (explainability)
- `sustainability_leverage` (triage priority)

### Python — rule score only

```python
from app.models import CarbonCategory
from app.scoring import compute_green_score

compute_green_score(
    CarbonCategory.HIGH, "Write-off", 12500,
    "Petrol Car (2.0L)", "petrol", 8, 92000
)
# → 18
```

---

## 13. FAQ (internal)

**Q: Why two scores (`green_score` and `sustainability_leverage`)?**  
A: Planet score = sustainability quality of the claim outcome. Leverage = business priority for intervention (carbon × settlement × £).

**Q: Does classification always use Ollama?**  
A: Only if Ollama is up. Otherwise rules classify. Scoring always computes rules first regardless.

**Q: Can explainability mismatch the displayed score?**  
A: Yes, when `score_source` is `"ollama"`. Factors show rule breakdown; number may be AI. Production would either force rules-only explainability or ask the model for structured rationale.

**Q: Where do CO₂ bars fit?**  
A: Separate module (`co2_estimates.py`). They visualise settlement paths but do not feed back into `green_score`.

**Q: Who owns tuning the weights?**  
A: Product / sustainability SME owns the tables in `scoring.py` and `motor.py`. Engineering owns orchestration in `scoring_service.py`.

---

## 14. Related docs

| Doc | Topic |
|-----|-------|
| [BACKEND.md](./BACKEND.md) | Backend + Ollama integration |
| [HLD.md](./HLD.md) | Three-layer architecture |
| [Q&A.md](./Q&A.md) | Stakeholder questions |
