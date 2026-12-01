import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import App from "./App.jsx";
import "./styles.css";
import { applyTheme, savedTheme } from "./lib/theme.js";

// Apply the saved theme before the first paint.
applyTheme(savedTheme());

// HashRouter (#/advise) works on GitHub Pages, which can't route every path back to index.html.
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>
);
