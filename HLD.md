# Green Claims Scorer — High-Level Design (HLD)

Architecture overview for engineering handover, security review, and presentation slides.

---

## Three-layer architecture

```mermaid
flowchart LR
  subgraph PL["Presentation layer"]
    P1[Dashboard UI]
    P2[Stat cards and UK map]
    P3[Claim cards and handler workflow]
    P4[CSV / JSON / API import]
    P5[Theme toggle]
  end

  subgraph AL["Application layer - FastAPI"]
    A1[REST API endpoints]
    A2[Scoring orchestration]
    A3[CO2 modelling engine]
    A4[Geo heatmap builder]
    A5[HTML report generator]
  end

  subgraph IL["Intelligence layer - Ollama + Rules"]
    I1[Llama 3.2 classification]
    I2[Deterministic fallback]
    I3[Explainability factors]
    I4[Alternative suggestions]
    I5[Motor / heating logic]
  end

  PL --> AL --> IL
```

**Presentation asset:** `presentation/outputs/green-claims-hackathon/architecture-layers.svg` (insert into PowerPoint)

| Layer | Responsibility |
|-------|----------------|
| **Presentation** | Command Center dashboard — hero metrics, heatmap, claim queue, handler cards, data import |
| **Application** | FastAPI — REST API, scoring pipeline, CO2 maths, geo aggregation, HTML report |
| **Intelligence** | Ollama (optional) + deterministic rules — classify, score, explain, suggest alternatives |

---

## System context

```mermaid
flowchart TB
  subgraph Users
    H[Claims handler]
    S[Sustainability / ops team]
    P[Platform integrator]
  end

  subgraph GreenClaimsScorer["Green Claims Scorer MVP"]
    UI[Presentation layer]
    API[Application layer]
    ENG[Intelligence layer]
  end

  subgraph External["Optional external services"]
    OL[Ollama Llama 3.2]
    PC[Postcodes.io]
    CI[Carbon Intensity API]
    EPC[EPC Open Data]
  end

  subgraph Insurer["Insurer systems (production)"]
    CP[Claims platform]
    DB[(Claims DB / lake)]
  end

  H --> UI
  S --> UI
  P --> API
  CP -->|Claim JSON| API
  DB -->|Batch / ETL| API
  UI --> API
  API --> ENG
  ENG --> OL
  ENG --> PC
  ENG --> CI
  ENG --> EPC
  API -->|ScoredClaim JSON| CP
  API --> UI
```

---

## End-to-end scoring flow (HLD)

High-level pipeline only — UI details are on the separate three-layer architecture diagram.

```mermaid
flowchart LR
  IN["① Input<br/>JSON · CSV · API import"]
  VAL["② Validate<br/>ClaimInput schema"]
  ENR["③ Enrich optional<br/>postcode · grid · EPC"]
  CLS{"④ Classify<br/>Ollama?"}
  AI["AI classify"]
  RUL["Rules classify"]
  SCR["⑤ Green score<br/>0–100 planet score"]
  CO2["⑥ CO₂ model<br/>settlement paths"]
  ALT["⑦ Alternatives<br/>EV · heat pump · etc."]
  EXP["⑧ Explain<br/>top 3 factors"]
  AGG["⑨ Aggregate<br/>summary + heatmap"]
  OUT["⑩ Output<br/>UI · REST · report"]

  IN --> VAL --> ENR --> CLS
  CLS -->|yes| AI --> SCR
  CLS -->|no / fallback| RUL --> SCR
  SCR --> CO2 --> ALT --> EXP --> AGG --> OUT
```

---

## Component responsibilities

| Layer | Component | Responsibility |
|-------|-----------|----------------|
| **Presentation** | Command Center UI | Hero metrics, UK heatmap, claim queue, handler cards, themes, health banners |
| **Application** | FastAPI gateway | `/api/v1/claims/score`, batch, heatmap, health, CORS, OpenAPI |
| **Application** | `scoring_service.py` | Wire validation → enrichment → classify → score → CO2 → alternatives |
| **Intelligence** | Rules engine | `classifier.py`, `scoring.py`, `motor.py` — always available fallback |
| **Intelligence** | Ollama | Optional Llama 3.2 classification/scoring via prompts |
| **Application** | CO2 science | `co2_estimates.py`, `ghg_factors.py` — UK-style baselines |
| **Intelligence** | Recommendations | `alternatives.py` — EV voucher, heat pump grant, etc. |
| **Application** | Geo | `geo.py` — postcode heatmap aggregation |
| **Application** | Enrichment | `enrichment/*` — Postcodes.io, Carbon Intensity, EPC |
| **Application** | Contract | Pydantic `models.py` — stable integration boundary |

---

## Handler UI information flow

```mermaid
flowchart TB
  LOAD[Load data source]
  HERO[Hero strip<br/>CO₂ savings · metrics]
  MAP[UK heatmap]
  FILTER[Optional region filter]
  QUEUE[Claim queue cards]
  CARD[Expanded handler card]

  LOAD --> HERO --> MAP --> QUEUE
  MAP -->|click region| FILTER --> QUEUE
  QUEUE -->|expand| CARD

  subgraph CardSections["Handler card (MVP)"]
    BAN[Triage banner if high carbon]
    S1["Step 1 · Offer customer"]
    S2["Step 2 · Settlement CO₂ bars"]
    S3["Step 3 · Score + factors"]
    SN[Claim snapshot]
  end

  CARD --> BAN --> S1 --> S2 --> S3 --> SN
```

---

## Production integration pattern

```mermaid
sequenceDiagram
  participant CP as Claims platform
  participant AD as Adapter service
  participant GCS as Green Claims Scorer API
  participant DVLA as Vehicle registry

  CP->>AD: Claim opened / updated
  AD->>DVLA: Optional enrich fuel · age · mileage
  AD->>GCS: POST /api/v1/claims/score
  GCS-->>AD: ScoredClaim JSON
  AD-->>CP: Embed score panel in handler UI
```

**Adapter owns:** field mapping, auth token, cache by `claim_id`, retry — scorer stays stateless.

---

## Deployment view (MVP vs production)

| Layer | MVP (demo) | Production target |
|-------|------------|-------------------|
| UI | Local Vite dev server | Static host or insurer portal embed |
| API | Single FastAPI process | Container + load balancer |
| AI | Local Ollama | Private hosted LLM or Azure OpenAI |
| Data | Sample CSV / in-memory | Claims DB connector, no CSV |
| Auth | Open localhost | Bearer API key / OAuth2 |
| Observability | `/health` | Metrics, audit log of score source |

---

## Assets for presentations

| Asset | Path | Use |
|-------|------|-----|
| **3-layer architecture SVG** | `presentation/outputs/green-claims-hackathon/architecture-layers.svg` | Three-tier diagram for PPT |
| **HLD flow SVG** | `presentation/outputs/green-claims-hackathon/hld-flow-diagram.svg` | End-to-end scoring flow for PPT |
| **Score Engine HLD** | `presentation/outputs/green-claims-hackathon/score-engine-hld.pptx` | 8-slide Score Engine deck (PowerPoint) |
| **Score Engine HTML** | `presentation/outputs/green-claims-hackathon/score-engine-presentation.html` | Browser presenter mode |
| **Score Engine SVGs** | `score-engine-hld-flow.svg`, `score-engine-formula.svg`, `score-engine-ai-rules.svg` | Insert into PowerPoint |
| **HTML deck** | `presentation/outputs/green-claims-hackathon/presentation.html` | Browser presenter mode |
| **Q&A** | [Q&A.md](./Q&A.md) | Judge prep |

---

## Related docs

- [README.md](./README.md)
- [DEMO_SCRIPT.md](./DEMO_SCRIPT.md)
- [Q&A.md](./Q&A.md)
