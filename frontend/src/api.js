const API_BASE = import.meta.env.VITE_API_BASE ?? "http://127.0.0.1:8000";

function scoreQueryParams(useOllama, useExternalData) {
  return `use_ollama=${useOllama}&use_external_data=${useExternalData}`;
}

export async function fetchHealth() {
  const response = await fetch(`${API_BASE}/health`);
  if (!response.ok) throw new Error("Backend unavailable");
  return response.json();
}

export async function scoreSampleClaims(useOllama = true, useExternalData = false) {
  const response = await fetch(
    `${API_BASE}/api/score/sample?${scoreQueryParams(useOllama, useExternalData)}`,
    { method: "POST" },
  );
  if (!response.ok) throw new Error("Failed to score sample claims");
  return response.json();
}

export async function scoreLargeClaims(useOllama = false, useExternalData = false) {
  const response = await fetch(
    `${API_BASE}/api/score/large?${scoreQueryParams(useOllama, useExternalData)}`,
    { method: "POST" },
  );
  if (!response.ok) throw new Error("Failed to score large claims dataset");
  return response.json();
}

export async function uploadClaimsFile(file, useOllama = true, useExternalData = false) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(
    `${API_BASE}/api/score/upload?${scoreQueryParams(useOllama, useExternalData)}`,
    { method: "POST", body: formData },
  );
  if (!response.ok) throw new Error("Failed to score uploaded file");
  return response.json();
}
