import { useEffect, useState } from "react";
import { THEMES, applyTheme, getStoredTheme } from "./theme.js";

export default function ThemeToggle() {
  const [theme, setTheme] = useState(getStoredTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return (
    <div className="theme-toggle" role="group" aria-label="Color theme">
      {Object.values(THEMES).map((option) => (
        <button
          key={option.id}
          type="button"
          className={`theme-toggle__btn ${theme === option.id ? "theme-toggle__btn--active" : ""}`}
          aria-pressed={theme === option.id}
          title={option.description}
          onClick={() => setTheme(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
