// Green Claims Scorer — Redesigned hackathon deck
const fs = await import("node:fs/promises");
const path = await import("node:path");
const { Presentation, PresentationFile } = await import("@oai/artifact-tool");

const W = 1280;
const H = 720;
const OUT_DIR = "/Users/mekachandrasekharareddy/green-claims-scorer/presentation/outputs/green-claims-hackathon";
const SCRATCH_DIR = "/Users/mekachandrasekharareddy/green-claims-scorer/tmp/slides/green-claims-hackathon";
const PREVIEW_DIR = path.join(SCRATCH_DIR, "preview");

const INK = "#0B1220";
const WHITE = "#FFFFFF";
const SOFT = "#F8FAFC";
const MUTED = "#64748B";
const LINE = "#CBD5E1";
const GREEN = "#22C55E";
const GREEN_D = "#15803D";
const TEAL = "#14B8A6";
const BLUE = "#3B82F6";
const AMBER = "#F59E0B";
const ROSE = "#F43F5E";
const TRANSPARENT = "#00000000";
const TITLE = "Poppins";
const BODY = "Lato";
const MONO = "Aptos Mono";

function line(fill = TRANSPARENT, width = 0) {
  return { style: "solid", fill, width };
}

function shape(slide, geometry, x, y, w, h, fill = TRANSPARENT, stroke = TRANSPARENT, sw = 0) {
  return slide.shapes.add({
    geometry,
    position: { left: x, top: y, width: w, height: h },
    fill,
    line: line(stroke, sw),
  });
}

function text(slide, value, x, y, w, h, opts = {}) {
  const {
    size = 18,
    color = INK,
    bold = false,
    face = BODY,
    align = "left",
    valign = "top",
    fill = TRANSPARENT,
  } = opts;
  const box = shape(slide, "rect", x, y, w, h, fill, TRANSPARENT, 0);
  box.text = value;
  box.text.fontSize = size;
  box.text.color = color;
  box.text.bold = bold;
  box.text.alignment = align;
  box.text.verticalAlignment = valign;
  box.text.typeface = face;
  box.text.insets = { left: 0, right: 0, top: 0, bottom: 0 };
  return box;
}

function bg(slide, dark = false) {
  slide.background.fill = dark ? INK : SOFT;
  if (!dark) {
    shape(slide, "rect", 0, 0, W, 8, GREEN, TRANSPARENT, 0);
    shape(slide, "ellipse", 1040, -80, 320, 320, "#22C55E14", TRANSPARENT, 0);
    shape(slide, "ellipse", -60, 560, 240, 240, "#3B82F614", TRANSPARENT, 0);
  }
}

function topBar(slide, label, n, total, dark = false) {
  const barH = 56;
  shape(slide, "rect", 0, 0, W, barH, dark ? "#111827" : WHITE, TRANSPARENT, 0);
  shape(slide, "rect", 0, barH - 3, W, 3, GREEN, TRANSPARENT, 0);
  text(slide, "🌿  GREEN CLAIMS SCORER", 48, 16, 360, 24, {
    size: 11,
    color: GREEN_D,
    bold: true,
    face: MONO,
  });
  text(slide, label.toUpperCase(), 420, 14, 440, 28, {
    size: 13,
    color: dark ? GREEN : INK,
    bold: true,
    face: MONO,
    align: "center",
  });
  text(slide, `${String(n).padStart(2, "0")} / ${String(total).padStart(2, "0")}`, 1120, 16, 112, 24, {
    size: 11,
    color: MUTED,
    bold: true,
    face: MONO,
    align: "right",
  });
}

function sectionTitle(slide, title, subtitle, y = 78) {
  text(slide, title, 56, y, 900, 52, { size: 34, color: INK, bold: true, face: TITLE });
  if (subtitle) {
    text(slide, subtitle, 58, y + 56, 860, 36, { size: 17, color: MUTED, face: BODY });
  }
}

function pill(slide, x, y, label, color = GREEN) {
  shape(slide, "roundRect", x, y, 130, 30, `${color}22`, color, 1);
  text(slide, label, x + 12, y + 5, 106, 20, {
    size: 11,
    color,
    bold: true,
    face: MONO,
    align: "center",
  });
}

function card(slide, x, y, w, h, title, body, accent = GREEN, icon = "●") {
  shape(slide, "roundRect", x, y, w, h, WHITE, LINE, 1);
  shape(slide, "rect", x, y + 12, 5, h - 24, accent, TRANSPARENT, 0);
  shape(slide, "ellipse", x + 24, y + 22, 40, 40, `${accent}18`, accent, 1.2);
  text(slide, icon, x + 24, y + 28, 40, 28, {
    size: 18,
    color: accent,
    bold: true,
    align: "center",
    face: TITLE,
  });
  text(slide, title, x + 78, y + 22, w - 98, 30, {
    size: 17,
    color: INK,
    bold: true,
    face: TITLE,
  });
  text(slide, body, x + 24, y + 72, w - 48, h - 88, { size: 14, color: MUTED, face: BODY });
}

function stepBox(slide, x, y, num, title, body, accent = GREEN) {
  const w = 210;
  const h = 168;
  shape(slide, "roundRect", x, y, w, h, WHITE, LINE, 1.2);
  shape(slide, "ellipse", x + 16, y + 16, 42, 42, accent, TRANSPARENT, 0);
  text(slide, String(num), x + 16, y + 22, 42, 30, {
    size: 20,
    color: WHITE,
    bold: true,
    align: "center",
    face: TITLE,
  });
  text(slide, title, x + 16, y + 68, w - 32, 34, {
    size: 15,
    color: INK,
    bold: true,
    face: TITLE,
  });
  text(slide, body, x + 16, y + 102, w - 32, 56, { size: 12, color: MUTED, face: BODY });
}

function techBlock(slide, x, y, w, h, title, items, accent, icon) {
  shape(slide, "roundRect", x, y, w, h, WHITE, LINE, 1.2);
  shape(slide, "rect", x, y, w, 48, accent, TRANSPARENT, 0);
  text(slide, `${icon}  ${title}`, x + 20, y + 12, w - 40, 28, {
    size: 18,
    color: WHITE,
    bold: true,
    face: TITLE,
  });
  text(slide, items, x + 20, y + 62, w - 40, h - 78, { size: 13, color: INK, face: BODY });
}

function slideCover(p) {
  const s = p.slides.add();
  bg(s, true);
  shape(s, "rect", 0, 0, 8, H, GREEN, TRANSPARENT, 0);
  shape(s, "ellipse", 980, 80, 360, 360, "#22C55E18", TRANSPARENT, 0);
  pill(s, 72, 88, "HACKATHON MVP", GREEN);
  text(s, "Green Claims\nScorer", 72, 138, 760, 170, {
    size: 58,
    color: WHITE,
    bold: true,
    face: TITLE,
  });
  text(s, "Carbon triage for insurance claims — score, flag, and recommend greener settlements", 72, 320, 680, 72, {
    size: 21,
    color: "#CBD5E1",
    face: BODY,
  });
  shape(s, "roundRect", 72, 430, 620, 120, "#FFFFFF12", GREEN, 1.2);
  const points = ["How it works", "Use cases", "Architecture", "Tech stack"];
  points.forEach((p, i) => {
    const x = 96 + i * 148;
    shape(s, "roundRect", x, 452, 128, 76, "#FFFFFF10", "#334155", 1);
    text(s, p, x + 8, 478, 112, 44, {
      size: 13,
      color: WHITE,
      bold: true,
      align: "center",
      valign: "middle",
      face: BODY,
    });
  });
  s.speakerNotes.setText("Intro: sustainability scoring tool for insurance claims handlers.");
}

function slideHowItWorks(p) {
  const s = p.slides.add();
  bg(s);
  topBar(s, "How it works", 2, 8);
  sectionTitle(
    s,
    "From claim input to carbon-aware decision",
    "Five-step pipeline — works on sample CSV, uploads, or REST API",
  );

  const steps = [
    ["Ingest claim", "CSV upload, sample dataset, or POST /api/v1/claims/score", BLUE],
    ["Classify asset", "AI (Ollama) or rules label HIGH / MEDIUM / LOW carbon", AMBER],
    ["Score & model CO₂", "Green score 0–100 + repair / replace / write-off kg CO₂e", GREEN],
    ["Enrich context", "Postcode, grid carbon, GHG factors, building profile", TEAL],
    ["Recommend action", "Greener alternatives + top 3 explainability factors", ROSE],
  ];

  steps.forEach(([title, body, color], i) => {
    stepBox(s, 56 + i * 236, 188, i + 1, title, body, color);
    if (i < 4) {
      shape(s, "rightArrow", 252 + i * 236, 252, 28, 28, color, TRANSPARENT, 0);
    }
  });

  shape(s, "roundRect", 56, 392, 1168, 88, "#ECFDF5", GREEN, 1.2);
  text(
    s,
    "Output: portfolio summary · UK postcode heatmap · per-claim cards with CO₂ bars and settlement recommendations",
    80,
    418,
    1120,
    40,
    { size: 16, color: GREEN_D, bold: true, align: "center", valign: "middle", face: BODY },
  );

  shape(s, "roundRect", 56, 508, 560, 148, WHITE, LINE, 1);
  text(s, "Handler sees instantly", 80, 528, 300, 28, { size: 16, color: INK, bold: true, face: TITLE });
  text(
    s,
    "• Which claims are high-carbon\n• How much CO₂ each settlement avoids\n• What greener alternative to offer (EV, heat pump, electric HVAC)",
    80,
    562,
    500,
    78,
    { size: 14, color: MUTED, face: BODY },
  );

  shape(s, "roundRect", 664, 508, 560, 148, WHITE, LINE, 1);
  text(s, "Platform integration", 688, 528, 300, 28, { size: 16, color: INK, bold: true, face: TITLE });
  text(
    s,
    "• REST API for claims platforms\n• Batch scoring for portfolios\n• HTML report at /report · OpenAPI at /docs",
    688,
    562,
    500,
    78,
    { size: 14, color: MUTED, face: BODY },
  );

  s.speakerNotes.setText("Walk through the 5 steps left to right.");
}

function slideUseCases(p) {
  const s = p.slides.add();
  bg(s);
  topBar(s, "Use cases", 3, 8);
  sectionTitle(s, "Where Green Claims Scorer adds value", "Real insurance scenarios from our sample dataset");

  card(
    s,
    56,
    178,
    580,
    210,
    "Motor write-off triage",
    "Petrol/diesel car total loss (C001) → flag high-carbon, score EV voucher alternative, quantify ~3,200 kg CO₂e avoided over vehicle lifetime.",
    ROSE,
    "🚗",
  );
  card(
    s,
    664,
    178,
    580,
    210,
    "Heating system claims",
    "Gas boiler repair (C003) or gas HVAC (C010) → recommend heat pump grant or electric HVAC retrofit instead of extending fossil heating.",
    AMBER,
    "🔥",
  );
  card(
    s,
    56,
    412,
    580,
    210,
    "Commercial fleet decisions",
    "Diesel van claim (C006) → electric van upgrade path with motor-aware scoring using age, mileage, and fuel type.",
    BLUE,
    "🚐",
  );
  card(
    s,
    664,
    412,
    580,
    210,
    "Portfolio carbon oversight",
    "Score 10–200 claims → heatmap by UK postcode, filter high-carbon, search single claim across all dashboard sections for handler review.",
    GREEN,
    "📊",
  );

  shape(s, "roundRect", 56, 648, 1188, 48, INK, TRANSPARENT, 0);
  text(
    s,
    "Target category: Motor & heating claims — frequent, high-emission, high leverage for sustainability",
    80,
    660,
    1140,
    28,
    { size: 14, color: WHITE, align: "center", valign: "middle", face: BODY },
  );

  s.speakerNotes.setText("Pick 2 use cases and tie to live demo claims.");
}

function slideArchitecture(p) {
  const s = p.slides.add();
  bg(s);
  topBar(s, "Architecture", 4, 8);
  sectionTitle(s, "Three-layer system design", "Loosely coupled — each layer can scale or swap independently");

  const layers = [
    {
      x: 56,
      title: "Presentation layer",
      sub: "React + Vite",
      color: BLUE,
      items: "Dashboard UI\nStat cards & UK map\nClaim cards & search\nCSV / JSON upload\nToggle: Ollama + external data",
    },
    {
      x: 456,
      title: "Application layer",
      sub: "FastAPI",
      color: GREEN,
      items: "REST API endpoints\nScoring orchestration\nCO₂ modelling engine\nGeo heatmap builder\nHTML report generator",
    },
    {
      x: 856,
      title: "Intelligence layer",
      sub: "Ollama + Rules",
      color: AMBER,
      items: "Llama 3.2 classification\nDeterministic fallback\nExplainability factors\nAlternative suggestions\nMotor/heating logic",
    },
  ];

  layers.forEach((layer, i) => {
    shape(s, "roundRect", layer.x, 168, 368, 340, WHITE, LINE, 1.4);
    shape(s, "rect", layer.x, 168, 368, 64, layer.color, TRANSPARENT, 0);
    text(s, layer.title, layer.x + 20, 178, 328, 28, {
      size: 18,
      color: WHITE,
      bold: true,
      face: TITLE,
    });
    text(s, layer.sub, layer.x + 20, 204, 328, 22, { size: 12, color: "#FFFFFFCC", face: MONO });
    text(s, layer.items, layer.x + 24, 252, 320, 230, { size: 14, color: INK, face: BODY });

    if (i < 2) {
      shape(s, "rightArrow", layer.x + 372, 320, 36, 36, GREEN_D, TRANSPARENT, 0);
    }
  });

  shape(s, "roundRect", 56, 536, 1168, 120, "#F1F5F9", LINE, 1);
  text(s, "External services (optional enrichment)", 80, 552, 400, 24, {
    size: 14,
    color: INK,
    bold: true,
    face: TITLE,
  });
  const services = ["Postcodes.io", "Carbon Intensity API", "UK GHG Factors", "EPC API", "Offline fallbacks"];
  services.forEach((svc, i) => {
    pill(s, 80 + i * 220, 588, svc, TEAL);
  });

  text(s, ":5173  →  :8000  →  :11434 (optional)     ·     CORS-enabled local demo", 80, 628, 1100, 22, {
    size: 12,
    color: MUTED,
    face: MONO,
    align: "center",
  });

  s.speakerNotes.setText("Stress rules fallback — demo works without Ollama.");
}

function slideTechStack(p) {
  const s = p.slides.add();
  bg(s);
  topBar(s, "Tech stack", 5, 8);
  sectionTitle(s, "Technologies we used", "Modern, lightweight stack — fast to build, easy to integrate");

  techBlock(
    s,
    56,
    168,
    580,
    250,
    "Frontend",
    "React 19\nVite 6\nVanilla CSS design system\nFetch API → REST\nComponents: Heatmap, UkMap, ClaimCard, StatCard",
    BLUE,
    "⚛",
  );
  techBlock(
    s,
    664,
    168,
    580,
    250,
    "Backend",
    "Python 3.9+\nFastAPI + Uvicorn\nPydantic v2 models\nhttpx async clients\nCSV / JSON parsing · CORS middleware",
    GREEN,
    "⚡",
  );
  techBlock(
    s,
    56,
    440,
    580,
    220,
    "AI & scoring",
    "Ollama (Llama 3.2) — optional\nRule-based classifier fallback\nGreen score algorithm (0–100)\nSettlement CO₂ modelling\nMotor: fuel, age, mileage",
    AMBER,
    "🤖",
  );
  techBlock(
    s,
    664,
    440,
    580,
    220,
    "Data & tooling",
    "Sample CSV (10 claims)\nLarge CSV (200 claims)\nstart-demo.sh one-command run\nOpenAPI / Swagger docs\nHTML portfolio report",
    TEAL,
    "📁",
  );

  s.speakerNotes.setText("Highlight FastAPI + React split for hackathon speed.");
}

function slideApiAndData(p) {
  const s = p.slides.add();
  bg(s);
  topBar(s, "API & data flow", 6, 8);
  sectionTitle(s, "Integration-ready REST API", "Drop into existing claims platforms");

  const rows = [
    ["POST", "/api/v1/claims/score", "Score single claim"],
    ["POST", "/api/v1/claims/score/batch", "Score multiple claims"],
    ["GET", "/api/v1/claims/sample/score", "Bundled sample dataset"],
    ["POST", "/api/score/upload", "Upload CSV or JSON file"],
    ["GET", "/api/geo/heatmap", "Postcode carbon heatmap"],
    ["GET", "/health", "API + Ollama status check"],
  ];

  shape(s, "roundRect", 56, 168, 720, 420, WHITE, LINE, 1.2);
  shape(s, "rect", 56, 168, 720, 44, INK, TRANSPARENT, 0);
  ["Method", "Endpoint", "Purpose"].forEach((h, i) => {
    text(s, h, 72 + i * 220, 178, 200, 24, {
      size: 12,
      color: WHITE,
      bold: true,
      face: MONO,
    });
  });

  rows.forEach(([method, endpoint, purpose], i) => {
    const y = 224 + i * 56;
    if (i % 2 === 0) shape(s, "rect", 56, y - 6, 720, 52, "#F8FAFC", TRANSPARENT, 0);
    text(s, method, 72, y, 80, 28, { size: 12, color: GREEN_D, bold: true, face: MONO });
    text(s, endpoint, 160, y, 300, 28, { size: 11, color: INK, face: MONO });
    text(s, purpose, 470, y, 280, 28, { size: 12, color: MUTED, face: BODY });
  });

  shape(s, "roundRect", 808, 168, 436, 200, WHITE, LINE, 1.2);
  text(s, "Query parameters", 832, 188, 300, 28, { size: 16, color: INK, bold: true, face: TITLE });
  text(
    s,
    "use_ollama=true|false\nuse_external_data=true|false\n\nExternal data enriches claims with postcode geocoding, regional grid carbon intensity, and UK government GHG benchmarks.",
    832,
    222,
    388,
    120,
    { size: 13, color: MUTED, face: BODY },
  );

  shape(s, "roundRect", 808, 388, 436, 200, "#ECFDF5", GREEN, 1.2);
  text(s, "Response includes", 832, 408, 300, 28, { size: 16, color: GREEN_D, bold: true, face: TITLE });
  text(
    s,
    "• ScoredClaim[] with green_score\n• settlement_co2_options (kg CO₂e)\n• greener_alternatives[]\n• top 3 score_factors\n• PortfolioSummary + heatmap[]",
    832,
    442,
    388,
    130,
    { size: 13, color: INK, face: BODY },
  );

  s.speakerNotes.setText("Show /docs live if judges ask about integration.");
}

function slideDashboard(p) {
  const s = p.slides.add();
  bg(s);
  topBar(s, "Dashboard", 7, 8);
  sectionTitle(s, "Handler-ready UI", "Designed for claims teams — no training required");

  const features = [
    ["Portfolio stats", "Total claims, high-carbon count, avg green score, CO₂ reduction potential", GREEN],
    ["UK heatmap", "Postcode bubbles sized by claim count, coloured by carbon intensity", BLUE],
    ["Claim cards", "Expandable cards with CO₂ comparison bars and greener alternatives", TEAL],
    ["Global search", "Find claim by ID — filters stats, map, and details to one claim", AMBER],
    ["Dataset switch", "Sample (10) or large (200) claims for portfolio demos", ROSE],
    ["Live toggles", "Ollama AI on/off · external data enrichment on/off", GREEN_D],
  ];

  features.forEach(([title, body, color], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    card(s, 56 + col * 604, 168 + row * 168, 580, 148, title, body, color, String(i + 1));
  });

  shape(s, "roundRect", 56, 680, 1188, 24, GREEN, TRANSPARENT, 0);
  text(s, "Demo: http://localhost:5173  ·  ./scripts/start-demo.sh", 80, 682, 1140, 20, {
    size: 12,
    color: WHITE,
    align: "center",
    valign: "middle",
    face: MONO,
  });

  s.speakerNotes.setText("Live demo: score sample, filter high-carbon, search C001.");
}

function slideClose(p) {
  const s = p.slides.add();
  bg(s, true);
  topBar(s, "Summary", 8, 8, true);
  shape(s, "roundRect", 56, 100, 1168, 520, "#FFFFFF08", GREEN, 1.2);

  text(s, "Key takeaways", 96, 132, 400, 40, { size: 28, color: WHITE, bold: true, face: TITLE });

  const takeaways = [
    ["How it works", "Ingest → classify → score CO₂ → enrich → recommend greener settlements"],
    ["Use cases", "Motor write-offs, heating claims, fleet upgrades, portfolio oversight"],
    ["Architecture", "React UI ↔ FastAPI ↔ Ollama + rules, with optional external enrichment"],
    ["Tech stack", "React · Vite · FastAPI · Python · Ollama · REST API · CSV datasets"],
  ];

  takeaways.forEach(([title, body], i) => {
    const y = 196 + i * 96;
    shape(s, "ellipse", 96, y, 12, 12, GREEN, TRANSPARENT, 0);
    text(s, title, 120, y - 4, 200, 28, { size: 17, color: GREEN, bold: true, face: TITLE });
    text(s, body, 120, y + 26, 980, 40, { size: 15, color: "#CBD5E1", face: BODY });
  });

  text(s, "Thank you — Questions?", 96, 560, 600, 44, {
    size: 36,
    color: WHITE,
    bold: true,
    face: TITLE,
  });
  text(s, "github.com/9603883623/Green", 96, 608, 500, 28, { size: 15, color: MUTED, face: MONO });

  s.speakerNotes.setText("Recap four pillars and invite questions.");
}

async function ensureDirs() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.mkdir(PREVIEW_DIR, { recursive: true });
}

async function createDeck() {
  const p = Presentation.create({ slideSize: { width: W, height: H } });
  slideCover(p);
  slideHowItWorks(p);
  slideUseCases(p);
  slideArchitecture(p);
  slideTechStack(p);
  slideApiAndData(p);
  slideDashboard(p);
  slideClose(p);
  return p;
}

async function saveBlob(blob, filePath) {
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()));
}

async function exportDeck(presentation) {
  await ensureDirs();
  for (let i = 0; i < presentation.slides.items.length; i++) {
    const slide = presentation.slides.items[i];
    const png = await presentation.export({ slide, format: "png", scale: 1 });
    await saveBlob(png, path.join(PREVIEW_DIR, `slide-${String(i + 1).padStart(2, "0")}.png`));
  }
  const pptx = await PresentationFile.exportPptx(presentation);
  const pptxPath = path.join(OUT_DIR, "Green-Claims-Scorer-Hackathon.pptx");
  await pptx.save(pptxPath);
  return pptxPath;
}

const deck = await createDeck();
const pptxPath = await exportDeck(deck);
console.log(pptxPath);
