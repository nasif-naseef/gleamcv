import { useEffect, useRef } from "react";

// The logo: a short list of three bars. The middle one has stepped out and is
// lit. Drawn on a 48 grid in steps of 3, so at 16px (a third) and 32px every
// edge is a whole pixel (docs/brand has the files). Same geometry as icon.svg.
// `saved`: a number that goes up when something has been saved; the lit bar
// steps back in and out once, so saving shows in the corner of the screen.
export default function Mark({ size = 28, saved = 0, tile = true, className = "" }) {
  const bar = useRef(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = bar.current;
    if (!el?.animate || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    el.animate(
      [
        { transform: "translateX(0)", opacity: 1 },
        { transform: "translateX(-7px)", opacity: 0.7, offset: 0.35 },
        { transform: "translateX(0)", opacity: 1 },
      ],
      { duration: 520, easing: "cubic-bezier(0.34, 1.4, 0.64, 1)" }
    );
  }, [saved]);
  return (
    <svg className={`mark ${className}`.trim()} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      {tile && <rect width="48" height="48" rx="12" fill="var(--acc)" />}
      <g fill={tile ? "var(--acc-on)" : "currentColor"}>
        <rect x="9" y="12" width="21" height="6" rx="1.8" opacity=".5" />
        <rect ref={bar} x="18" y="21" width="21" height="6" rx="1.8" />
        <rect x="9" y="30" width="21" height="6" rx="1.8" opacity=".5" />
      </g>
    </svg>
  );
}
