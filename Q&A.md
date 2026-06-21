# Green Claims Scorer — Judge & Stakeholder Q&A

Quick answers for hackathon judges, product owners, and engineering handover.

---

## Product & problem

| Question | Answer |
|----------|--------|
| **What problem does this solve?** | Motor and heating claims (petrol/diesel vehicles, gas/oil boilers, gas HVAC) are frequent and high-emission. Handlers choose repair, replace, or write-off without seeing carbon impact. We surface that at the moment of decision. |
| **Who is the user?** | Claims handlers and sustainability teams — not data scientists. The UI uses plain language and a 3-step card workflow. |
| **What is a “planet score”?** | **0–100, where 100 is best for the planet.** Low scores flag high-carbon assets and settlement paths that need greener alternatives. |
| **How does the score engine work internally?** | Two phases: classify → score. Formula examples for HIGH/MEDIUM/LOW: [PLANET_SCORE.md](./PLANET_SCORE.md). Full pipeline: [SCORE_ENGINE.md](./SCORE_ENGINE.md). |
| **What claims do you target first?** | Motor + heating — highest volume and substitution opportunity (EV voucher, heat pump grant, electric HVAC, etc.). |

---

## Demo & UI

| Question | Answer |
|----------|--------|
| **How do I run the demo?** | `cd ~/green-claims-scorer && ./scripts/start-demo.sh` → open http://localhost:5173 |
| **What data sources work?** | **Load sample data** (10 claims), **Upload CSV/JSON**, or **Import from API URL** — no file required in production. |
| **What is the Command Center layout?** | Hero strip (CO₂ savings + portfolio metrics) → UK heatmap → claim queue below. Click a map region to filter the queue by postcode. |
| **How does the handler card work?** | Expand a claim: (1) What to offer, (2) Compare settlement CO₂ bars, (3) Why this score + top factors, plus claim snapshot. High-carbon claims show a **Flagged for triage** banner with flag icon. |
| **Command vs Forest theme?** | **Command** — slate operational dashboard (default). **Forest** — flat green, borderless variant. Toggle in the top bar. |
| **Why no category filter pills?** | Map region filter + sorted claim queue is enough for the MVP demo; handlers triage from the queue and expanded cards. |

---

## AI & scoring

| Question | Answer |
|----------|--------|
| **Is the AI trained on our claims data?** | **No.** Pre-trained Llama 3.2 via Ollama + prompts. Deterministic Python rules enforce consistency. |
| **How is CO₂ calculated?** | UK GHG-style operational baselines (embedded factors) × settlement multipliers (repair / replace / write-off). Greener alternative savings from curated substitution estimates. |
| **What is explainability?** | Top **3 score factors** per claim with point deltas (e.g. `−4 pts`) and plain-English impact text. Built from rule components even when Ollama sets the final score — see [SCORE_ENGINE.md](./SCORE_ENGINE.md) §8. |
| **Can scores be wrong?** | MVP uses benchmarks and rules; production would add DVLA, EPC, and supplier-specific embodied carbon. Rules + audit trail (`classification_source`, `score_source`) support governance. |

---

## Integration & production

| Question | Answer |
|----------|--------|
| **Can this plug into our claims platform?** | **Yes.** `POST /api/v1/claims/score` with JSON — same contract the React UI uses. Bearer auth documented for production. |
| **Why CSV in the repo?** | Hackathon sample data only. Production sends JSON from the claims platform or an adapter — **no CSV upload required**. |
| **Batch scoring?** | `POST /api/v1/claims/score/batch` for overnight MIS / data-lake jobs. |
| **Event-driven pattern?** | Claim updated → queue worker → enrich (DVLA/EPC) → score API → write to scores table or push back to platform. Scorer stays stateless. |
| **What is not built yet?** | Enforced auth, persistent claims DB, enterprise LLM hosting, rate limiting, full audit UI. Integration surface and scoring brain are in place. |

---

## Architecture (one-liners)

| Question | Answer |
|----------|--------|
| **Frontend?** | Command Center dashboard — hero, heatmap, claim queue, handler cards |
| **Backend?** | FastAPI — validation, scoring orchestration, REST `/api/v1/*`, OpenAPI docs. |
| **Backend / Ollama?** | FastAPI scores claims; Ollama classifies + scores when running; Python rules always handle CO₂, alternatives, explainability. See [BACKEND.md](./BACKEND.md). |
| **External data?** | Optional enrichment: Postcodes.io, Carbon Intensity API, EPC client, embedded UK GHG factors. |
| **See full HLD?** | [HLD.md](./HLD.md) + `architecture-layers.svg` (3-tier) + `hld-flow-diagram.svg` (flow) |

---

## Judging criteria

| Criteria | How we address it |
|----------|-------------------|
| **Impact (40%)** | Flags high-carbon claims; quantifies kg CO₂ savings and portfolio reduction % |
| **Innovation (25%)** | Motor-aware scoring, settlement CO₂ modelling, sector-specific greener alternatives |
| **User experience (20%)** | Handler-ready 3-step cards, map triage, explainability — minimal training |
| **Tech execution (15%)** | Reliable scoring, versioned REST API, validation before/after score |

---

## Troubleshooting (live demo)

| Issue | Fix |
|-------|-----|
| Backend offline | Start API on port 8000; red banner clears when healthy |
| Empty queue after map click | Click **Clear** on region banner or another map area |
| Port 8000 in use | `kill $(lsof -t -i:8000)` and restart |

---

## URLs

| Resource | URL |
|----------|-----|
| Dashboard | http://localhost:5173 |
| API docs | http://127.0.0.1:8000/docs |
| Health | http://127.0.0.1:8000/health |
| HTML report | http://127.0.0.1:8000/report |

---

## Related docs

- [README.md](./README.md) — setup, API, scoring overview  
- [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) — 5-minute live pitch script  
- [DEMO.md](./DEMO.md) — 3-minute checklist  
- [HLD.md](./HLD.md) — high-level design & flow diagrams  
