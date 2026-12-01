import { useId } from "react";

// A round registrar's stamp with text around the rim and a word in the middle. Decorative.
export default function Seal({ word, rim = "QUEUSC  REGISTRATION  A.Y. 2026-2027", className = "" }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={`seal ${className}`.trim()} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <path id={`rim-${id}`} d="M60 60m-45 0a45 45 0 1 1 90 0a45 45 0 1 1-90 0" />
      </defs>
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="60" cy="60" r="35" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <text className="seal-rim"><textPath href={`#rim-${id}`} startOffset="0">{rim}</textPath></text>
      <path d="M42 51h36M42 69h36" stroke="currentColor" strokeWidth="1" />
      <text className="seal-word" x="60" y="63.6" textAnchor="middle">{word}</text>
    </svg>
  );
}
