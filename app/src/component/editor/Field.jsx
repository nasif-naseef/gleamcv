import { useId } from "react";

// Ctrl/Cmd + B, I, K wrap the selection in the resume's formatting markers.
const WRAP = { b: ["**", "**"], i: ["*", "*"], k: ["[", "](https://)"] };

function wrapSelection(e, onChange) {
  const keys = WRAP[e.key.toLowerCase()];
  if (!keys || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
  e.preventDefault();
  const el = e.currentTarget;
  const { selectionStart: a, selectionEnd: b, value } = el;
  const [open, close] = keys;
  const inner = value.slice(a, b) || (e.key.toLowerCase() === "k" ? "link text" : "");
  onChange(value.slice(0, a) + open + inner + close + value.slice(b));
  // Keep the wrapped text selected, after React writes the new value.
  requestAnimationFrame(() => el.setSelectionRange(a + open.length, a + open.length + inner.length));
}

// A labelled text input or textarea. `aside` sits opposite the label (e.g. a checkbox).
// `options` become suggestions (a datalist): the field still takes any text.
const words = (text) => text.trim().split(/\s+/).filter(Boolean).length;

// `formatting={false}` for multiline text that prints as typed (an address).
// `wordTarget` ([min, max]) shows a live word count against a suggested range.
function Field({
  label, value, onChange, multiline, help, type = "text", aside, options, formatting = true, wordTarget, changed, ...rest
}) {
  const fmt = multiline && formatting;
  // Spellcheck prose; never links, emails or phone numbers.
  const spellCheck = ["text", "search"].includes(type) || Boolean(multiline);
  const count = wordTarget ? words(value) : 0;
  const countState = !wordTarget || count === 0 ? "" : count < wordTarget[0] ? "is-short" : count > wordTarget[1] ? "is-long" : "is-ok";
  const id = useId();
  const Input = multiline ? "textarea" : "input";
  const labelEl = (
    <label className="field-label" htmlFor={id}>
      {label}
      {changed && <span className="field-changed"> · changed</span>}
    </label>
  );
  return (
    <div className={changed ? "field is-changed" : "field"}>
      {aside ? (
        <div className="field-top">
          {labelEl}
          {aside}
        </div>
      ) : (
        labelEl
      )}
      <Input
        id={id}
        className="input"
        type={multiline ? undefined : type}
        value={value}
        spellCheck={spellCheck}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={fmt ? (e) => wrapSelection(e, onChange) : undefined}
        aria-describedby={[help && `${id}-help`, fmt && `${id}-fmt`].filter(Boolean).join(" ") || undefined}
        aria-keyshortcuts={fmt ? "Control+B Control+I Control+K" : undefined}
        list={options ? `${id}-list` : undefined}
        dir="auto"
        {...rest}
      />
      {options && (
        <datalist id={`${id}-list`}>
          {options.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      )}
      {help && (
        <p className="field-help" id={`${id}-help`}>
          {help}
        </p>
      )}
      {wordTarget && (
        <p className={`field-help field-count ${countState}`} aria-live="polite">
          {count === 1 ? "1 word" : `${count} words`} · aim for {wordTarget[0]}–{wordTarget[1]}
        </p>
      )}
      {fmt && (
        <p className="field-help field-format" id={`${id}-fmt`}>
          <code>**bold**</code> <code>*italic*</code> <code>[link](url)</code>
          <span className="visually-hidden">: formatting you can type, or use Control B, I and K.</span>
        </p>
      )}
    </div>
  );
}

export default Field;
