# Local demo guide (3 minutes)

Quick version of [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) — for demo day.

## Start

```bash
cd ~/green-claims-scorer
./scripts/start-demo.sh
```

Open **http://localhost:5173** — badge should say **API ready**.

---

## 3-minute flow

### Problem (30 sec)
> “Motor and heating claims — cars, boilers, HVAC — have a hidden carbon cost. Handlers don’t see it today.”

Click **Load sample data**. Point at **CO₂ reduction potential** and **High impact**.

### Tool (90 sec)
1. Click a **map region** → queue filters → **Clear**
2. Expand **C001** → triage flag → EV offer → settlement bars → score factors
3. Optional: **C003** or **C010** for heating

### Close (30 sec)
> “Production connects via REST API. Same scoring for the dashboard and the claims platform.”

---

## Cheat sheet

| Claim | Say this |
|-------|----------|
| C001 | EV voucher, ~3,200 kg CO₂/yr |
| C003 | Heat pump instead of gas boiler repair |
| C010 | Electric HVAC retrofit |

**Score:** 100 = best for the planet.

---

## If something breaks

| Issue | Fix |
|-------|-----|
| Backend offline | Run `./scripts/start-demo.sh` again |
| Empty queue after map | Click **Clear** on region banner |
| Port 8000 busy | `kill $(lsof -t -i:8000)` and restart |

Full script: **[DEMO_SCRIPT.md](./DEMO_SCRIPT.md)**
