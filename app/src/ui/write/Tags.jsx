import { useId, useLayoutEffect, useRef, useState } from "react";
import { useApp } from "../context";
import { Button } from "../controls";
import { Icon } from "../icons";
import "./write.css";

// A list of short things typed one at a time (skills, interests, achievements). Enter or "Add" adds the
// text; commas and new lines in pasted text make several. Each item has a remove button; removing one
// moves focus to the next item's button (or the box), so the keyboard never falls to the page.
//
//   <Tags section="skills" label="Add a skill" placeholder="Roadmapping" empty="Nothing here yet." />
// variant "list" shows each item as a line of text (achievements), "chips" as small tags.
export default function Tags({ section, label, placeholder, empty, variant = "chips", hint }) {
  const app = useApp();
  const items = app.resume[section];
  const id = useId();
  const [text, setText] = useState("");
  const box = useRef(null);
  const list = useRef(null);
  const focus = useRef(null); // after a removal: the index of the button to focus, or "box"

  useLayoutEffect(() => {
    const f = focus.current;
    if (f === null) return;
    focus.current = null;
    const buttons = list.current?.querySelectorAll("[data-remove]");
    (f === "box" ? box.current : buttons?.[Math.min(f, buttons.length - 1)] ?? box.current)?.focus();
  });

  const add = () => {
    const parts = variant === "list" ? [text] : text.split(/[,\n]/);
    for (const part of parts) app.addTag(section, part);
    setText("");
    box.current?.focus();
  };
  const isList = variant === "list";
  // What an AI added or took out of this list, until the change is kept or undone (Changes to review).
  const touched = app.review.panel.changes.filter((c) => c.path[0] === section && c.tag !== undefined);
  const added = touched.filter((c) => c.kind === "added").map((c) => c.tag);
  const removed = touched.filter((c) => c.kind === "removed").map((c) => c.tag);

  return (
    <div className="tags">
      <div className="field">
        <label className="field-label" htmlFor={id}>
          {label}
        </label>
        {hint && (
          <p className="field-hint" id={`${id}-h`}>
            {hint}
          </p>
        )}
        <div className="tag-row">
          <input
            id={id}
            ref={box}
            dir="auto"
            className="input"
            type="text"
            placeholder={placeholder}
            value={text}
            aria-describedby={hint ? `${id}-h` : undefined}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                add();
              }
            }}
          />
          <Button variant="line" icon="plus" disabled={text.trim() === ""} onClick={add}>
            Add
          </Button>
        </div>
      </div>
      {touched.length > 0 && (
        <p className="tags-changed">
          <span className="tag">Changed by your AI</span>
          {added.length > 0 && <span dir="auto">Added: {added.join(", ")}.</span>}
          {removed.length > 0 && <span dir="auto">Taken out: {removed.join(", ")}.</span>}
        </p>
      )}
      {items.length === 0 ? (
        <p className="tags-empty">{empty}</p>
      ) : (
        <ul className={isList ? "tag-lines" : "tag-chips"} ref={list} aria-label={label.replace(/^Add (a |an )?/i, "") || label}>
          {items.map((item, index) => (
            <li key={`${item}-${items.slice(0, index).filter((i) => i === item).length}`} data-changed={added.includes(item) || undefined}>
              <span dir="auto">{item}</span>
              <button
                type="button"
                className="tag-x press"
                data-remove
                aria-label={`Remove ${item}`}
                onClick={() => {
                  focus.current = index < items.length - 1 ? index : items.length > 1 ? index - 1 : "box";
                  app.removeTag(section, index);
                }}
              >
                <Icon name="x" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
