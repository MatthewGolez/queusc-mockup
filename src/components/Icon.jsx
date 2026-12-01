import { createElement } from "react";
import { DUO, ICONS } from "./icons.js";

// Decorative by default; put the accessible label on the button or link that holds the icon.
export default function Icon({ name, className = "" }) {
  const parts = ICONS[name] || [];
  return (
    <svg className={`ic ic-${name} ${className}`.trim()} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {parts.map(([tag, { duo, ...attrs }], i) => createElement(tag, { key: i, ...attrs, ...(duo ? DUO : {}) }))}
    </svg>
  );
}
