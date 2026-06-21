const API_BASE = import.meta.env.VITE_API_BASE ?? "http://127.0.0.1:8000";

export async function fetchHealth() {
  const response = await fetch(`${API_BASE}/health`);
  if (!response.ok) throw new Error("Backend unavailable");
  return response.json();
}

export async function scoreSampleClaims() {
  const response = await fetch(`${API_BASE}/api/score/sample`, { method: "POST" });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw new Error(parseApiError(detail, "Failed to load sample data"));
  }
  return response.json();
}

function parseApiError(detail, fallback) {
  if (detail?.detail?.message) {
    const validation = detail.detail.validation;
    if (validation?.before_errors?.length) {
      return `${detail.detail.message}: ${validation.before_errors[0]}`;
    }
    return detail.detail.message;
  }
  if (typeof detail?.detail === "string") return detail.detail;
  return fallback;
}

export async function uploadClaimsFile(file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(`${API_BASE}/api/score/upload`, { method: "POST", body: formData });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw new Error(parseApiError(detail, "Failed to score uploaded file"));
  }
  return response.json();
}

export async function importClaimsFromApi(url, apiToken = null) {
  const response = await fetch(`${API_BASE}/api/score/import`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url,
      api_token: apiToken || undefined,
    }),
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw new Error(parseApiError(detail, "Failed to import claims from API"));
  }
  return response.json();
}
