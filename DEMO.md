# Local demo guide (3 minutes)

No cloud deployment needed. Run everything on your laptop.

## One-command start

```bash
cd ~/green-claims-scorer
chmod +x scripts/start-demo.sh
./scripts/start-demo.sh
```

Then open **http://localhost:5173**

---

## Or two terminals

**Terminal 1 — API**
```bash
cd ~/green-claims-scorer/backend
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

**Terminal 2 — UI**
```bash
cd ~/green-claims-scorer/frontend
npm run dev
```

---

## Before judges arrive (2 min checklist)

- [ ] Backend shows `Application startup complete`
- [ ] Frontend opens at http://localhost:5173
- [ ] Status badge shows **API ready** (Ollama optional — off is fine)
- [ ] Click **Score sample (10)** once to load data
- [ ] Optional: select **Large dataset (200)** to show UK map with more bubbles
- [ ] Optional: turn on **Use external data** (works offline with fallbacks)

---

## 3-minute pitch flow

### 1. Problem (30 sec)
> "We target motor and heating claims — petrol/diesel, gas boilers, gas HVAC. They're frequent and high-emission."

Point at **High-carbon flagged** stat card.

### 2. Tool (90 sec)
1. Show **UK map heatmap** (switch to large dataset for impact)
2. Filter **High-carbon**
3. Expand **C001** (petrol write-off) → CO₂ bars, EV alternative
4. Expand **C003** or **C010** (heating) → greener alternatives
5. Show **top 3 factors** on any claim

### 3. Future (30 sec)
> "Production would connect to the insurer's claims platform via REST API, plus DVLA, EPC, and supplier carbon data."

Mention: `http://127.0.0.1:8000/docs` if they ask about API.

---

## URLs (local only)

| What | URL |
|------|-----|
| Dashboard | http://localhost:5173 |
| HTML report | http://127.0.0.1:8000/report |
| API docs | http://127.0.0.1:8000/docs |
| Health check | http://127.0.0.1:8000/health |

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Port 8000 in use | `kill $(lsof -t -i:8000)` then restart |
| Backend offline in UI | Start Terminal 1 first |
| Slow with external data | Normal first time; or turn toggle off |
| Ollama not installed | Uncheck **Use Ollama** — rules fallback works |

---

## Files for demo

- Sample data: `backend/data/sample_claims.csv` (10 claims)
- Large data: `backend/data/claims_large.csv` (200 claims)
- Regenerate large CSV: `python3 backend/scripts/generate_claims.py`
