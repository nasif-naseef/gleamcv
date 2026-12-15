import { useId, useState } from "react";
import SectionHead from "./SectionHead";
import { Icon } from "../icons";

// Tags are added with Enter, a keyboard action, so they appear without animation.
// Keyed by text (and repeat count), so removing one tag never remounts the rest.
// Free-text list editor: type, press Enter (or Add) to add; × removes.
// variant "chips" is used for skills, "list" for achievements.
function TagListEditor({ title, hint, label, placeholder, empty, items, onAdd, onRemove, variant = "chips", number }) {
  const id = useId();
  const [text, setText] = useState("");
  const add = () => {
    onAdd(text);
    setText("");
  };
  const isList = variant === "list";

  return (
    <>
      <SectionHead title={title} hint={hint} number={number} />
      <div className="field tag-field">
        <label className="field-label" htmlFor={id}>
          {label}
        </label>
        <div className="tag-input">
          <input
            id={id}
            dir="auto"
            className="input"
            type="text"
            placeholder={placeholder}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
          />
          <button type="button" className="btn btn-secondary" onClick={add} disabled={text.trim() === ""}>
            <Icon name="plus" />
            Add
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="empty-note">{empty}</p>
      ) : (
        <ul className={isList ? "list-items" : "chips"}>
          {items.map((item, index) => (
            <li className={isList ? "list-item" : "chip"} key={`${item}-${items.slice(0, index).filter((i) => i === item).length}`}>
              {isList ? <p>{item}</p> : item}
              <button
                type="button"
                className="icon-btn icon-btn-danger"
                aria-label={`Remove ${item}`}
                onClick={() => onRemove(index)}
              >
                <Icon name="x" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default TagListEditor;
