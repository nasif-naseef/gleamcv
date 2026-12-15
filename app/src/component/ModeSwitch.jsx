import { useId, useLayoutEffect, useRef, useState } from "react";
import { MODES, MODE_IDS } from "../resume/modes";
import { getTemplate } from "../resume/templates";
import { SECTION_LABELS } from "./SectionNav";
import { canAnimate, reducedMotion } from "../motion/motion";

// "Resume for: Student / Professional / Developer". A radio group, because it is
// one choice among three; switching only reorders and re-lays-out, never deletes.
// Each option states what it does to the page: column count and the lead section.
// The column count is the template's, so it follows a template chosen in Theme.
const layoutNote = (mode, template) =>
  `${getTemplate({ mode: mode.id, theme: { template } }).layout === "two-column" ? "Two columns" : "One column"}, ${SECTION_LABELS[mode.order[0]].toLowerCase()} first`;

// The selected look is a second, inverted copy of the three cells laid over the
// first and clipped to the chosen one (Emil's clip-path tabs). Moving the clip
// moves the highlight and recolours the text in one motion, which separate
// colour transitions per cell can never keep in sync. The clip is driven by
// --i on the overlay itself (see .mode-overlay), so it also works when the
// cells stack vertically on very narrow phones.
function ModeSwitch({ mode, template = "auto", onChange, legend = "Resume for" }) {
  const id = useId();
  const index = Math.max(0, MODE_IDS.indexOf(mode));
  // Arrow keys on a radio group are a keyboard action: no animation for them.
  const [instant, setInstant] = useState(false);
  const instantRef = useRef(false);
  const markInput = (keyboard) => {
    instantRef.current = keyboard;
    setInstant(keyboard);
  };
  const overlayRef = useRef(null);
  const first = useRef(true);

  // Reduced motion: the highlight jumps (no travel), but a short opacity settle
  // keeps the change legible.
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = overlayRef.current;
    if (!instantRef.current && reducedMotion() && canAnimate(el)) {
      el.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 200, easing: "ease" });
    }
  }, [index]);

  return (
    <fieldset
      className="mode-switch"
      data-instant={instant || undefined}
      onKeyDown={() => markInput(true)}
      onPointerDown={() => markInput(false)}
    >
      <legend className="mode-legend">{legend}</legend>
      <div className="mode-options">
        {MODE_IDS.map((key) => (
          <label key={key} className="mode-option">
            <input
              type="radio"
              name="resume-mode"
              value={key}
              checked={mode === key}
              onChange={() => onChange(key, instantRef.current)}
              aria-describedby={`${id}-${key}`}
            />
            <span className="mode-box" aria-hidden="true" />
            <span className="mode-name">{MODES[key].label}</span>
            <span className="mode-note" id={`${id}-${key}`} aria-hidden="true">
              {layoutNote(MODES[key], template)}
            </span>
          </label>
        ))}
        <div className="mode-overlay" ref={overlayRef} style={{ "--i": index }} aria-hidden="true">
          {MODE_IDS.map((key) => (
            <span key={key} className="mode-option mode-copy">
              <span className="mode-box" />
              <span className="mode-name">{MODES[key].label}</span>
              <span className="mode-note">{layoutNote(MODES[key], template)}</span>
            </span>
          ))}
        </div>
      </div>
      {/* Keyed so the new summary enters with a short blur crossfade. */}
      <p className="mode-summary" key={mode}>
        {MODES[mode].summary} <span className="mode-keeps">Switching never deletes anything.</span>
      </p>
    </fieldset>
  );
}

export default ModeSwitch;
