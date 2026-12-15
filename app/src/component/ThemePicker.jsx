import { useEffect, useId, useRef } from "react";
import { DEFAULT_PALETTE, FONT_OPTIONS, PALETTE_NAMES } from "../resume/model";
import { Icon } from "./icons";
import { LANGUAGES } from "../resume/i18n";
import { weakColors } from "../resume/contrast";
import { MODES } from "../resume/modes";
import { getTemplate } from "../resume/templates";
import { editedStyle } from "../resume/styles";

const FONTS = FONT_OPTIONS;

// Colour inputs only accept #rrggbb; palette colours can be any CSS colour,
// so let the browser parse them once and remember the answer.
const hexCache = new Map();
const HEX = /^#[\da-f]{6}$/i;
function toHex(color) {
  if (HEX.test(color)) return color;
  if (!hexCache.has(color)) {
    const probe = document.createElement("span");
    probe.style.color = color;
    const m = probe.style.color.match(/\d+/g);
    hexCache.set(color, m ? `#${m.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("")}` : "#000000");
  }
  return hexCache.get(color);
}

// Labels for the page options in model.js PAGE_OPTIONS, in the same order.
const PAGE_CONTROLS = [
  { key: "paper", label: "Paper", options: [["a4", "A4"], ["letter", "Letter"]], names: ["A4", "US Letter"] },
  { key: "size", label: "Text size", options: [["small", "S"], ["medium", "M"], ["large", "L"]], names: ["Small", "Medium", "Large"] },
  { key: "spacing", label: "Line spacing", options: [["compact", "Tight"], ["normal", "Normal"], ["relaxed", "Airy"]] },
  { key: "margins", label: "Side margins", options: [["narrow", "Narrow"], ["normal", "Normal"], ["wide", "Wide"]] },
  { key: "align", label: "Header", options: [["left", "Left"], ["center", "Centred"]] },
  { key: "photo", label: "Photo", options: [["auto", "Mode"], ["round", "Round"], ["square", "Square"], ["hidden", "Hide"]] },
];

// A row of radio buttons drawn as a segmented control.
function Segmented({ name, label, options, names, value, onChange }) {
  return (
    <div className="seg-row" role="radiogroup" aria-label={label}>
      <span className="seg-label" aria-hidden="true">
        {label}
      </span>
      <div className="seg">
        {options.map(([v, text], i) => (
          <label key={v} className="seg-option">
            <input
              type="radio"
              name={name}
              value={v}
              checked={value === v}
              onChange={() => onChange(v)}
              aria-label={names?.[i]}
            />
            <span>{text}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

function paletteName(index) {
  return PALETTE_NAMES[index] ?? `Custom ${index - DEFAULT_PALETTE.length + 1}`;
}

// Uses the native popover attribute: light-dismiss and Escape come for free.
// It scales out of its trigger: the panel hangs from the trigger's right edge
// with transform-origin top right. Opened from the keyboard, it appears at once.
// The panel lines its right edge up with the Theme button, but never leaves the
// window: on a phone the button is far from the right edge, and a panel as wide
// as the screen would start off-screen. 344 is the panel's width in app.css.
const PANEL_WIDTH = 344;
const EDGE = 8;
export function panelRight(viewportWidth, buttonRight) {
  const width = Math.min(PANEL_WIDTH, viewportWidth - 2 * EDGE);
  return Math.max(EDGE, Math.min(viewportWidth - buttonRight, viewportWidth - EDGE - width));
}

// What a person changed from the template's look, in words: "the font and text size".
const STYLE_WORDS = { primary: "colours", secondary: "colours", activeIndex: "colours", fontFamily: "font", size: "text size", spacing: "line spacing", margins: "margins", align: "header", photo: "photo" };
export function changedWords(edited) {
  const words = [...new Set(Object.keys(edited).map((k) => STYLE_WORDS[k]))];
  if (words.length < 2) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

function ThemePicker({ theme, mode = "professional", onChoosePalette, onSavePalette, onRemovePalette, onThemeChange, onBrowseTemplates, onResetLook }) {
  const id = useId();
  const panelId = `theme-${id}`;
  const isCustom = theme.activeIndex < 0 || theme.activeIndex >= theme.palette.length;
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  // The template now printing; the gallery (TemplateGallery) is where it changes.
  const current = getTemplate({ mode, theme });
  const modeLabel = MODES[mode]?.label ?? "this mode";
  // The look below is this template's; what the person changed is kept for it.
  const changed = changedWords(editedStyle({ mode, theme }));

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const place = (e) => {
      if (e.newState !== "open" || !triggerRef.current) return;
      const r = triggerRef.current.getBoundingClientRect();
      panel.style.right = `${panelRight(window.innerWidth, r.right)}px`;
    };
    panel.addEventListener("beforetoggle", place);
    return () => panel.removeEventListener("beforetoggle", place);
  }, []);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="btn btn-ghost"
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && panelRef.current?.setAttribute("data-instant", "")}
        onPointerDown={() => panelRef.current?.removeAttribute("data-instant")}
        popoverTarget={panelId}
        aria-label="Theme"
        data-tip="Template, colours, font, text size and spacing"
      >
        <span className="theme-trigger-swatch" aria-hidden="true">
          <span style={{ background: theme.primary }} />
          <span style={{ background: theme.secondary }} />
        </span>
        <span className="btn-label-sm">Theme</span>
      </button>
      <div ref={panelRef} id={panelId} popover="auto" className="theme-panel" aria-label="Theme">
        <h2 className="group-title">Template</h2>
        <button
          type="button"
          className="tpl-current"
          aria-haspopup="dialog"
          onClick={() => {
            panelRef.current?.hidePopover();
            onBrowseTemplates?.();
          }}
        >
          <span>
            {current.label}
            <small>{theme.template === "auto" ? `Following the mode: ${modeLabel}` : current.summary}</small>
          </span>
          <span className="tpl-current-action">Browse templates</span>
        </button>
        <p className="tpl-look">
          {changed ? (
            <>
              You changed the {changed} for {current.label}.{" "}
              <button type="button" className="tpl-look-reset" onClick={onResetLook}>
                Reset to {current.label}&rsquo;s look
              </button>
            </>
          ) : (
            `Colours, font and spacing are ${current.label}’s own. Changes you make stay with this template.`
          )}
        </p>

        <h2 className="group-title">Palette</h2>
        <div className="swatches">
          {theme.palette.map((colors, index) => {
            const custom = index >= DEFAULT_PALETTE.length;
            return (
              <span className="swatch-wrap" key={index}>
                <button
                  type="button"
                  className="swatch"
                  aria-label={paletteName(index)}
                  aria-pressed={index === theme.activeIndex}
                  onClick={() => onChoosePalette(index)}
                >
                  <span className="swatch-chips" aria-hidden="true">
                    <span style={{ background: colors[0] }} />
                    <span style={{ background: colors[1] }} />
                  </span>
                  <span className="swatch-name" aria-hidden="true">
                    {paletteName(index)}
                  </span>
                </button>
                {custom && (
                  <button
                    type="button"
                    className="swatch-remove"
                    aria-label={`Remove ${paletteName(index)}`}
                    onClick={() => onRemovePalette(index)}
                  >
                    <Icon name="x" />
                  </button>
                )}
              </span>
            );
          })}
        </div>

        <h2 className="group-title">Custom colours</h2>
        <div className="color-inputs">
          <label className="color-field">
            <input
              type="color"
              value={toHex(theme.primary)}
              aria-label="Primary colour"
              aria-describedby={`${panelId}-pri`}
              onChange={(e) => onThemeChange({ primary: e.target.value, activeIndex: -1 })}
            />
            <span aria-hidden="true">
              Primary
              <small id={`${panelId}-pri`}>Name and headings</small>
            </span>
          </label>
          <label className="color-field">
            <input
              type="color"
              value={toHex(theme.secondary)}
              aria-label="Accent colour"
              aria-describedby={`${panelId}-acc`}
              onChange={(e) => onThemeChange({ secondary: e.target.value, activeIndex: -1 })}
            />
            <span aria-hidden="true">
              Accent
              <small id={`${panelId}-acc`}>Rules, links, bullets</small>
            </span>
          </label>
        </div>
        {weakColors(theme).map((w) => (
          <p key={w.which} className="color-warn" role="status">
            <span>
              {w.which === "primary"
                ? `The primary colour is hard to read on white (${w.ratio} : 1). Text needs ${w.min} : 1.`
                : `The accent colour is faint on white (${w.ratio} : 1). Rules and links need ${w.min} : 1.`}
            </span>
            <button type="button" className="btn btn-secondary" onClick={() => onThemeChange({ [w.which]: w.fix, activeIndex: -1 })}>
              Darken it
            </button>
          </p>
        ))}
        {isCustom && (
          <button
            type="button"
            className="btn btn-secondary btn-block"
            onClick={() => onSavePalette([toHex(theme.primary), toHex(theme.secondary)])}
          >
            Save these colours
          </button>
        )}

        <h2 className="group-title">Resume font</h2>
        <div className="font-list" role="radiogroup" aria-label="Resume font">
          {FONTS.map((font) => (
            <label key={font.value} className="font-option" style={{ fontFamily: font.value }}>
              <input
                type="radio"
                name={`${panelId}-font`}
                value={font.value}
                checked={theme.fontFamily === font.value}
                onChange={() => onThemeChange({ fontFamily: font.value })}
              />
              <span>{font.label}</span>
              <small>{font.note}</small>
            </label>
          ))}
        </div>

        <h2 className="group-title">Page</h2>
        <div className="seg-list">
          <div className="seg-row">
            <label className="seg-label" htmlFor={`${panelId}-lang`}>
              Page language
            </label>
            <select
              id={`${panelId}-lang`}
              className="seg-select"
              value={theme.language}
              onChange={(e) => onThemeChange({ language: e.target.value })}
              aria-describedby={`${panelId}-lang-note`}
            >
              {Object.entries(LANGUAGES).map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <p className="seg-note" id={`${panelId}-lang-note`}>
            Headings and words like “Present”. What you write stays as you wrote it.
          </p>
          {PAGE_CONTROLS.map((c) => (
            <Segmented
              key={c.key}
              name={`${panelId}-${c.key}`}
              {...c}
              value={theme[c.key]}
              onChange={(v) => onThemeChange({ [c.key]: v })}
            />
          ))}
        </div>
      </div>
    </>
  );
}

export default ThemePicker;
