import { useState } from "react";
import { THEMES, applyTheme, savedTheme } from "../lib/theme.js";

const LABELS = { auto: "Auto", light: "Light", dark: "Dark" };

// A three-way switch: follow the device, or always light, or always dark.
export default function ThemeToggle({ className = "" }) {
  const [theme, setTheme] = useState(savedTheme);
  const pick = (t) => {
    applyTheme(t);
    setTheme(t);
  };
  return (
    <div className={`theme-toggle ${className}`.trim()} role="group" aria-label="Theme">
      {THEMES.map((t) => (
        <button key={t} type="button" aria-pressed={theme === t} onClick={() => pick(t)}>{LABELS[t]}</button>
      ))}
    </div>
  );
}
