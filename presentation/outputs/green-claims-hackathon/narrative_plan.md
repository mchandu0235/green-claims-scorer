# Green Claims Scorer — Hackathon Presentation

## Audience
Hackathon judges and teammates — technical and business stakeholders.

## Objective
Explain the problem, HLD, three-layer architecture, handler workflow, API integration, and impact in ~10 minutes.

## Narrative arc
Problem → Solution → HLD flow → Scoring pipeline → **Three-layer architecture** → Handler UI → API → Impact → Q&A

## Slide list (10 slides — HTML deck)
1. **Title** — Green Claims Scorer
2. **Problem** — Invisible carbon at settlement time
3. **Solution** — Carbon triage Command Center
4. **HLD flow** — End-to-end scoring path (`hld-flow-diagram.svg`)
5. **Scoring** — Nine-step pipeline per claim
6. **Architecture** — Presentation · Application · Intelligence (`architecture-layers.svg`)
7. **Handler UI** — 3-step claim card walkthrough
8. **API** — Production JSON integration (no CSV)
9. **Impact** — Judging criteria alignment
10. **Roadmap & Q&A** — Production path + quick answers

## Assets

| File | Use |
|------|-----|
| `presentation.html` | Browser deck — Present mode (← → arrows) |
| `architecture-layers.svg` | **Three-layer diagram** — insert into PowerPoint (Slide 6) |
| `hld-flow-diagram.svg` | End-to-end flow — insert into PowerPoint (Slide 4) |
| `../Q&A.md` | Full judge Q&A |
| `../HLD.md` | Mermaid diagrams + component table |

## Visual system
Three-layer boxes: blue (Presentation), green (Application / FastAPI), orange (Intelligence / Ollama + Rules).

## Live demo cue (after slide 7)
1. Load sample data at http://localhost:5173
2. Click heatmap region → filtered queue
3. Expand C001 — triage flag, offer, CO2 bars, score factors
