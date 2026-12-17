import { useId, useLayoutEffect, useRef } from "react";
import { Icon } from "../icons";
import { wrapSelection } from "./format";
import "./controls.css";

// The panel's building blocks. A view is these, in order: a Field or Area for
// each thing to write, a TwoUp to put two short ones side by side, ChoiceCards
// or ListRows for choices, a Segmented control or Switch for settings,
// ColourDots for colour, Buttons, and a Notice for anything that needs saying.
// Every one takes a plain `label` (never blank) and passes other props on to
// the element underneath.

export function Button({ variant = "quiet", icon, iconAfter, className = "", children, type = "button", ...rest }) {
  return (
    <button type={type} className={`btn btn-${variant} press ${className}`.trim()} data-pulse={variant === "solid" ? "" : undefined} {...rest}>
      {icon && <Icon name={icon} size={18} />}
      {children}
      {iconAfter && <Icon name={iconAfter} size={19} />}
    </button>
  );
}

// A quiet text button with an icon: "Add another job", "Ask your AI about this".
export function TextButton({ icon, className = "", children, type = "button", ...rest }) {
  return (
    <button type={type} className={`text-btn press ${className}`.trim()} {...rest}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </button>
  );
}

function Labelled({ id, label, hint, error, changed, children }) {
  return (
    <div className="field" data-changed={changed || undefined}>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {hint && (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {children}
      {changed && <span className="tag field-changed" id={`${id}-changed`}>
          Changed by your AI
        </span>}
      {error && (
        <p className="field-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const describedBy = (id, hint, error, extra, changed) => [hint && `${id}-hint`, changed && `${id}-changed`, error && `${id}-error`, extra].filter(Boolean).join(" ") || undefined;

// Prose is spellchecked; links, emails and numbers are not.
const spellsOk = (type) => ["text", "search"].includes(type);

// One line of text. `value` and `onChange(text)`; any other props go to the <input>.
export function Field({ label, hint, error, changed, value, onChange, type = "text", className = "", ...rest }) {
  const id = useId();
  return (
    <Labelled id={id} label={label} hint={hint} error={error} changed={changed}>
      <input
        id={id}
        className={`input ${className}`.trim()}
        type={type}
        value={value}
        spellCheck={spellsOk(type)}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={describedBy(id, hint, error, null, changed)}
        aria-invalid={error ? true : undefined}
        dir="auto"
        {...rest}
      />
    </Labelled>
  );
}

// Several lines of text that grows as you type. Ctrl or Cmd with B, I and K
// wrap the selection in the page's formatting marks (turn off with formatting={false}).
// The wrap is typed in with execCommand so the box's undo history survives it.
export function Area({ label, hint, error, changed, value, onChange, formatting = true, rows = 4, className = "", ...rest }) {
  const id = useId();
  const box = useRef(null);
  // Grow to fit the text (field-sizing: content is not everywhere yet).
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  const onKeyDown = (e) => {
    if (!formatting) return;
    const el = e.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const done = wrapSelection(e, value);
    if (!done) return;
    e.preventDefault();
    // Typed into the box the way the browser types, so Ctrl+Z still undoes it and what
    // was typed before it (writing the value through React would wipe the undo history).
    // Where the browser cannot do that, the value is set directly.
    const insert = done.text.slice(start, done.text.length - (value.length - end));
    let typed = false;
    try {
      typed = document.execCommand?.("insertText", false, insert) === true;
    } catch {
      typed = false;
    }
    if (!typed) onChange(done.text);
    requestAnimationFrame(() => el.setSelectionRange(done.from, done.to));
  };
  return (
    <Labelled id={id} label={label} hint={hint} error={error} changed={changed}>
      <textarea
        id={id}
        ref={box}
        className={`input area ${className}`.trim()}
        rows={rows}
        value={value}
        spellCheck
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        aria-describedby={describedBy(id, hint, error, formatting ? `${id}-keys` : null, changed)}
        aria-keyshortcuts={formatting ? "Control+B Control+I Control+K" : undefined}
        aria-invalid={error ? true : undefined}
        dir="auto"
        {...rest}
      />
      {formatting && (
        <span className={/\*\*[^*]+\*\*/.test(value) ? "field-hint" : "visually-hidden"} id={`${id}-keys`}>
          {/\*\*[^*]+\*\*/.test(value) && "Words between ** print in bold. "}
          Formatting keys: Control B for bold, I for italic, K for a link.
        </span>
      )}
    </Labelled>
  );
}

export const TwoUp = ({ children }) => <div className="two">{children}</div>;

// A choice with a title and a line under it (Start, Saved). It is a button.
export function ChoiceCard({ title, text, className = "", type = "button", ...rest }) {
  return (
    <button type={type} className={`choice press ${className}`.trim()} {...rest}>
      <b>{title}</b>
      {text && <span>{text}</span>}
    </button>
  );
}
export const Choices = ({ children, label }) => (
  <div className="choices" role="group" aria-label={label}>
    {children}
  </div>
);

// A row in a list: a title, a detail beside it, and what it does on the right
// (a chevron by default; pass `expanded` for a row that opens something).
export function ListRow({ title, detail, trailing, expanded, className = "", type = "button", ...rest }) {
  return (
    <button type={type} className={`row press ${className}`.trim()} aria-expanded={expanded} {...rest}>
      <b>{title}</b>
      {/* A space between the two, so the visible words read as one phrase: a label that names the row must contain them. */}
      {detail && " "}
      {detail && <span>{detail}</span>}
      {trailing ?? (expanded === undefined ? null : <Icon name={expanded ? "up" : "down"} size={18} />)}
    </button>
  );
}
export const Rows = ({ children }) => <div className="rows">{children}</div>;

// One choice out of a few: arrow keys move between them. options: [{ value, label }].
export function Segmented({ label, value, options, onChange }) {
  const items = useRef([]);
  const move = (e, at) => {
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: options.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + options.length) % options.length;
    onChange(options[next].value);
    items.current[next]?.focus();
  };
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((option, i) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on || (value === undefined && i === 0) ? 0 : -1}
            ref={(el) => (items.current[i] = el)}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => move(e, i)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

// A setting that is on or off.
export function Switch({ label, hint, checked, onChange, className = "" }) {
  const id = useId();
  return (
    <div className={`switch-row ${className}`.trim()}>
      <span className="switch-text">
        <span id={`${id}-l`}>{label}</span>
        {hint && <small id={`${id}-h`}>{hint}</small>}
      </span>
      <button type="button" role="switch" className="switch" aria-checked={checked} aria-labelledby={`${id}-l`} aria-describedby={hint ? `${id}-h` : undefined} onClick={() => onChange(!checked)}>
        <i />
      </button>
    </div>
  );
}

// The colour choices. colours: [{ value: "#34678c", name: "Harbour" }].
export function ColourDots({ label, colours, value, onPick }) {
  return (
    <div className="dots" role="group" aria-label={label}>
      {colours.map((colour) => (
        <button key={colour.value + colour.name} type="button" aria-label={colour.name} aria-pressed={colour.value === value} onClick={(e) => onPick(colour, e)}>
          <i style={{ "--dot": colour.value }} />
        </button>
      ))}
    </div>
  );
}

// Something worth saying: tone is "info", "warn" or "error". `action` is a node (a Button).
// `onClose` adds a small button that hides it.
export function Notice({ tone = "info", title, children, action, onClose, live = false, className = "" }) {
  return (
    <div className={`notice ${className}`.trim()} data-tone={tone} data-closable={onClose ? "" : undefined} role={tone === "error" ? "alert" : live ? "status" : undefined}>
      <Icon name={tone === "info" ? "info" : tone === "warn" ? "info" : "x"} size={20} />
      <div className="notice-body">
        {title && <b>{title}</b>}
        {children && <p>{children}</p>}
      </div>
      {onClose && (
        <button type="button" className="icon-btn notice-x press" aria-label="Hide this message" onClick={onClose}>
          <Icon name="x" size={18} />
        </button>
      )}
      {action}
    </div>
  );
}

export const Lede = ({ children }) => <p className="lede">{children}</p>;
export const Subheading = ({ children }) => <h2 className="sub">{children}</h2>;
// A line that says what to do when there is nothing to show yet.
export const Divider = ({ children }) => <div className="or">{children}</div>;
