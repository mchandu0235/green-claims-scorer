# Planet Score — Formula & Examples

Clear guide to how the **planet score** (green score) is calculated, with **worked examples for HIGH, MEDIUM, and LOW** carbon claims.

**Code:** `backend/app/scoring.py` (formula) · `backend/app/motor.py` (vehicle adjustments) · `backend/app/classifier.py` (category)

**Related:** [SCORE_ENGINE.md](./SCORE_ENGINE.md) (full engine pipeline) · [BACKEND.md](./BACKEND.md) (API)

---

## 1. What is the planet score?

| Property | Detail |
|----------|--------|
| **Field name** | `green_score` in API response |
| **Range** | **0–100** |
| **Meaning** | **100 = best for the planet.** Lower = worse sustainability / higher carbon concern |
| **Used for** | Handler card display, portfolio average, triage context |
| **Triage flag** | `is_high_carbon = true` when **category is HIGH** — not based on score number alone |

The score is computed by **adding adjustments** to a category base, then clamping to 0–100.

---

## 2. The formula (one line)

```
planet_score = clamp(0, 100,
    CATEGORY_BASE
  + settlement_adjustment
  + value_adjustment
  + motor_adjustment   ← 0 if not a motor claim
)
```

**Rules path only** — Ollama may replace the final number when running (see [SCORE_ENGINE.md](./SCORE_ENGINE.md) §6).

---

## 3. Adjustment tables

### Step 1 — Category base (starting point)

Classification (HIGH / MEDIUM / LOW) sets where the score begins:

| Carbon category | Base score | Typical final range* |
|-----------------|------------|----------------------|
| **HIGH** | **22** | ~5–30 (high carbon assets) |
| **MEDIUM** | **42** | ~33–50 |
| **LOW** | **85** | ~75–100 (green assets) |

\*After settlement, value, and motor adjustments.

**How category is assigned:** keyword rules on `asset_type` (petrol → HIGH, heat pump → LOW, hybrid → MEDIUM). Ollama can override when running.

---

### Step 2 — Settlement adjustment

| Settlement type | Points | Why |
|-----------------|--------|-----|
| **Repair** | **−8** | Keeps high-carbon asset running |
| **Replace** | **−2** | Like-for-like replacement |
| **Rebuild** | **−4** | Partial rebuild |
| **Write-off** | **+6** | Opens greener substitution (EV, heat pump) |

---

### Step 3 — Claim value adjustment

Higher £ value → slightly lower score (more leverage to intervene):

| Repair cost (£) | Points |
|-----------------|--------|
| ≥ 100,000 | **−5** |
| ≥ 15,000 | **−3** |
| ≥ 5,000 | **0** |
| < 5,000 | **+2** |

---

### Step 4 — Motor adjustments (motor claims only)

Applies when `asset_type` contains: car, van, vehicle, hybrid, motor.

#### Fuel type

| Fuel | Points |
|------|--------|
| Petrol | **−4** |
| Diesel | **−4** |
| Hybrid | **−2** |
| Electric | **+4** |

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

Fuel + age + mileage **stack** (summed together).

---

## 4. How to read a score

| Score band | Plain English | Handler action |
|------------|---------------|----------------|
| **0–25** | Very high carbon concern | Strong triage — offer greener alternative |
| **26–45** | Moderate concern | Review settlement path and alternatives |
| **46–70** | Neutral / mixed | Monitor; substitution may still help |
| **71–100** | Good sustainability profile | Lower priority; still show CO₂ context |

**Remember:** HIGH-carbon assets are **flagged for triage** regardless of whether the score is 5 or 28 — the flag follows **category**, not the number.

---

## 5. HIGH category examples

HIGH assets: petrol/diesel cars, gas boilers, oil boilers, gas HVAC, etc.  
**Base score: 22**

### Example H1 — C001 Petrol car, write-off (demo claim)

| Input | Value |
|-------|-------|
| Asset | Petrol Car (2.0L) |
| Settlement | Write-off |
| Cost | £12,500 |
| Fuel / age / mileage | petrol · 8 yrs · 92,000 |

| Step | Calculation | Total |
|------|-------------|-------|
| Category base | HIGH | **22** |
| Settlement | Write-off +6 | **28** |
| Value | £12,500 (≥£5k, <£15k) → 0 | **28** |
| Motor fuel | Petrol −4 | **24** |
| Motor age | 8 years −3 | **21** |
| Motor mileage | 92,000 −3 | **18** |

**Planet score: 18/100** · Flagged for triage · Greener offer: EV voucher

---

### Example H2 — C006 Diesel van, repair (worst-case HIGH motor)

| Input | Value |
|-------|-------|
| Asset | Diesel Van |
| Settlement | **Repair** (keeps asset running) |
| Cost | £9,800 |
| Fuel / age / mileage | diesel · 6 yrs · 145,000 |

| Step | Calculation | Total |
|------|-------------|-------|
| Category base | HIGH | **22** |
| Settlement | Repair −8 | **14** |
| Value | £9,800 → 0 | **14** |
| Motor fuel | Diesel −4 | **10** |
| Motor age | 6 yrs → 0 | **10** |
| Motor mileage | 145,000 −5 | **5** |

**Planet score: 5/100** · Lowest in sample portfolio · Repair + diesel + high mileage

---

### Example H3 — C003 Gas boiler, repair (HIGH non-motor)

| Input | Value |
|-------|-------|
| Asset | Gas Boiler (24kW) |
| Settlement | Repair |
| Cost | £3,400 |
| Motor fields | N/A |

| Step | Calculation | Total |
|------|-------------|-------|
| Category base | HIGH | **22** |
| Settlement | Repair −8 | **14** |
| Value | £3,400 (<£5k) +2 | **16** |
| Motor | Not a motor claim → 0 | **16** |

**Planet score: 16/100** · Greener offer: heat pump grant

---

### Example H4 — C010 Gas HVAC, high-value repair

| Input | Value |
|-------|-------|
| Asset | Office HVAC (gas) |
| Settlement | Repair |
| Cost | **£38,000** |

| Step | Calculation | Total |
|------|-------------|-------|
| Category base | HIGH | **22** |
| Settlement | Repair −8 | **14** |
| Value | £38,000 (≥£15k) −3 | **11** |
| Motor | 0 | **11** |

**Planet score: 11/100** · High value + repair + gas HVAC = strong intervention case

---

### Same asset, different settlement (HIGH petrol car)

Fixed: Petrol car, £12,500, 8 yrs, 92k miles, petrol.

| Settlement | Settlement adj | Motor total | **Final score** |
|------------|------------------|-------------|-----------------|
| **Repair** | −8 | −10 | **4** |
| Replace | −2 | −10 | **10** |
| **Write-off** | +6 | −10 | **18** |

**Takeaway:** Write-off scores **higher** (better for planet) because it enables EV substitution — even though the asset is still HIGH carbon.

---

## 6. MEDIUM category examples

MEDIUM assets: hybrid cars, commercial property, rebuilds, offices.  
**Base score: 42**

### Example M1 — C009 Hybrid car, write-off

| Input | Value |
|-------|-------|
| Asset | Hybrid Car (1.5L) |
| Settlement | Write-off |
| Cost | £15,600 |
| Fuel / age / mileage | hybrid · 4 yrs · 62,000 |

| Step | Calculation | Total |
|------|-------------|-------|
| Category base | MEDIUM | **42** |
| Settlement | Write-off +6 | **48** |
| Value | £15,600 (≥£15k) −3 | **45** |
| Motor fuel | Hybrid −2 | **43** |
| Motor age | 4 yrs → 0 | **43** |
| Motor mileage | 62,000 → 0 | **43** |

**Planet score: 43/100** · Not flagged (MEDIUM) · Write-off still helps vs repair

---

### Example M2 — C005 Commercial property, rebuild, very high value

| Input | Value |
|-------|-------|
| Asset | Commercial Property |
| Settlement | Rebuild |
| Cost | **£220,000** |

| Step | Calculation | Total |
|------|-------------|-------|
| Category base | MEDIUM | **42** |
| Settlement | Rebuild −4 | **38** |
| Value | £220,000 (≥£100k) −5 | **33** |
| Motor | 0 | **33** |

**Planet score: 33/100** · Large £ claim pulls score down (intervention leverage)

---

### MEDIUM vs HIGH — same settlement, different asset

| Claim | Category | Settlement | Cost | **Score** |
|-------|----------|------------|------|-----------|
| Hybrid write-off (C009) | MEDIUM | Write-off | £15,600 | **43** |
| Petrol write-off (C001) | HIGH | Write-off | £12,500 | **18** |

**Takeaway:** Category base (42 vs 22) is the biggest differentiator — hybrid starts 20 points higher.

---

## 7. LOW category examples

LOW assets: electric vehicles, heat pumps, solar, wind, battery storage.  
**Base score: 85**

### Example L1 — C002 Electric vehicle, write-off (best in portfolio)

| Input | Value |
|-------|-------|
| Asset | Electric Vehicle |
| Settlement | Write-off |
| Cost | £18,200 |
| Fuel / age / mileage | electric · 3 yrs · 41,000 |

| Step | Calculation | Total |
|------|-------------|-------|
| Category base | LOW | **85** |
| Settlement | Write-off +6 | **91** |
| Value | £18,200 (≥£15k) −3 | **88** |
| Motor fuel | Electric +4 | **92** |
| Motor age | 3 yrs +1 | **93** |
| Motor mileage | 41,000 → 0 | **93** |

**Planet score: 93/100** · Best score in demo data · Still shows CO₂ context in UI

---

### Example L2 — C004 Heat pump, replace

| Input | Value |
|-------|-------|
| Asset | Heat Pump |
| Settlement | Replace |
| Cost | £5,100 |

| Step | Calculation | Total |
|------|-------------|-------|
| Category base | LOW | **85** |
| Settlement | Replace −2 | **83** |
| Value | £5,100 → 0 | **83** |
| Motor | 0 | **83** |

**Planet score: 83/100** · Already green asset; replace is acceptable path

---

### Example L3 — C007 Solar panel array, replace

| Input | Value |
|-------|-------|
| Asset | Solar Panel Array |
| Settlement | Replace |
| Cost | £14,000 |

| Step | Calculation | Total |
|------|-------------|-------|
| Category base | LOW | **85** |
| Settlement | Replace −2 | **83** |
| Value | £14,000 (≥£5k, <£15k) → 0 | **83** |
| Motor | 0 | **83** |

**Planet score: 83/100**

---

### LOW motor vs LOW non-motor

| Claim | Motor adj | **Score** |
|-------|-----------|-----------|
| Electric vehicle write-off (C002) | +5 (fuel + age) | **93** |
| Heat pump replace (C004) | 0 | **83** |
| Solar replace (C007) | 0 | **83** |

**Takeaway:** LOW category already scores high; electric motor details can push toward 90+.

---

## 8. All 10 demo claims — quick reference

Scores computed with **rules path** (same as when Ollama is off).

| ID | Asset | Category | Settlement | Cost | Motor adj | **Score** | Triage flag |
|----|-------|----------|------------|------|-----------|-----------|-------------|
| C001 | Petrol car | HIGH | Write-off | £12,500 | −10 | **18** | Yes |
| C002 | Electric vehicle | LOW | Write-off | £18,200 | +5 | **93** | No |
| C003 | Gas boiler | HIGH | Repair | £3,400 | 0 | **16** | Yes |
| C004 | Heat pump | LOW | Replace | £5,100 | 0 | **83** | No |
| C005 | Commercial property | MEDIUM | Rebuild | £220,000 | 0 | **33** | No |
| C006 | Diesel van | HIGH | Repair | £9,800 | −9 | **5** | Yes |
| C007 | Solar panels | LOW | Replace | £14,000 | 0 | **83** | No |
| C008 | Oil boiler | HIGH | Repair | £2,900 | 0 | **16** | Yes |
| C009 | Hybrid car | MEDIUM | Write-off | £15,600 | −2 | **43** | No |
| C010 | Gas HVAC | HIGH | Repair | £38,000 | 0 | **11** | Yes |

**Portfolio average (demo):** ~40.3/100

---

## 9. Score breakdown template

Use this template for any claim:

```
1. Classify asset        → HIGH (22) | MEDIUM (42) | LOW (85)
2. Add settlement        → repair -8 | replace -2 | write-off +6 | rebuild -4
3. Add claim value band  → 100k+ -5 | 15k+ -3 | 5k+ 0 | <5k +2
4. Add motor (if any)    → fuel + age + mileage (stacked)
5. Clamp                 → max(0, min(100, total))
```

### Verify in Python

```bash
cd ~/green-claims-scorer/backend
source .venv/bin/activate
python3 -c "
from app.models import CarbonCategory
from app.scoring import compute_green_score
print(compute_green_score(
    CarbonCategory.HIGH, 'Write-off', 12500,
    'Petrol Car (2.0L)', 'petrol', 8, 92000
))
"
# → 18
```

### Verify via API

```bash
curl -s -X POST http://127.0.0.1:8000/api/v1/claims/score \
  -H "Content-Type: application/json" \
  -d '{"claim_id":"C001","asset_type":"Petrol Car (2.0L)","repair_cost":12500,"settlement_type":"Write-off","location":"London, SE1","vehicle_age_years":8,"mileage":92000,"fuel_type":"petrol"}' \
  | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['green_score'], d['carbon_category'], d['score_factors'])"
```

---

## 10. Common questions

**Q: Why does C001 score 18 on write-off but we still flag it?**  
A: Category is **HIGH** (petrol). The flag means “high-carbon asset — suggest greener path.” 18 is low vs a heat pump at 83.

**Q: Why does write-off add +6 points?**  
A: It is the settlement path with the **most substitution opportunity** (EV, heat pump), not because write-off is inherently green.

**Q: Why does a £220k claim score lower than a £5k claim (same category)?**  
A: Higher value = more business leverage to intervene, so the value band nudges the score down (−3 or −5).

**Q: Does Ollama change these numbers?**  
A: It can **replace** the final score when running. The examples above are the **rules path** — reproducible and used for explainability factors.

**Q: Is planet score the same as sustainability leverage?**  
A: **No.** Leverage is a separate 0–100 triage priority score (carbon × settlement × £). See [SCORE_ENGINE.md](./SCORE_ENGINE.md) §7.

---

## 11. Related docs

| Doc | Topic |
|-----|-------|
| [SCORE_ENGINE.md](./SCORE_ENGINE.md) | Full engine pipeline, Ollama, audit tags |
| [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) | Live demo talking points |
| [score-engine-formula.svg](./presentation/outputs/green-claims-hackathon/score-engine-formula.svg) | Visual formula diagram for PPT |
