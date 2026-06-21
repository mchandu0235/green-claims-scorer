export const THEMES = {
  command: {
    id: "command",
    label: "Command",
    description: "Slate operational dashboard",
  },
  forest: {
    id: "forest",
    label: "Forest",
    description: "Flat borderless green theme",
  },
};

const STORAGE_KEY = "green-claims-theme";
const DEFAULT_THEME = "forest";

export function getStoredTheme() {
  if (typeof window === "undefined") return DEFAULT_THEME;
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === "forest" || stored === "command" ? stored : DEFAULT_THEME;
}

export function applyTheme(themeId) {
  const theme = themeId === "forest" ? "forest" : "command";
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(STORAGE_KEY, theme);
  return theme;
}

export function initTheme() {
  return applyTheme(getStoredTheme());
}

export function toggleTheme() {
  const next = getStoredTheme() === "forest" ? "command" : "forest";
  return applyTheme(next);
}
