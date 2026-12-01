/* Light, dark or auto (follow the device). Saved per browser; auto when storage is blocked. */
const KEY = "queusc.theme";
export const THEMES = ["auto", "light", "dark"];

export function savedTheme() {
  try {
    const t = localStorage.getItem(KEY);
    return THEMES.includes(t) ? t : "auto";
  } catch {
    return "auto";
  }
}

export function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === "auto") delete root.dataset.theme;
  else root.dataset.theme = theme;
  try { localStorage.setItem(KEY, theme); } catch { /* storage blocked: lasts until reload */ }
}
