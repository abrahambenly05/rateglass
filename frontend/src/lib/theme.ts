export type Theme = "light" | "dark";

// Also read by the inline script in index.html, so keep the two in sync.
export const THEME_STORAGE_KEY = "rateglass-theme";

/** The theme already on the page, set by index.html before React loads. */
export function getCurrentTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage can be blocked (e.g. private mode); the theme still applies for this visit.
  }
}
