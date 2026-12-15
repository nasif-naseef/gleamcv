import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Field from "./Field";
import SectionHead from "./SectionHead";
import { useChanged } from "../review/ReviewContext";
import { Icon } from "../icons";
import { blankRole } from "../../resume/model";
import { EASE_OUT, canAnimate, flip, fromKeyboard, reducedMotion } from "../../motion/motion";

// `changed(key)`: whether an agent changed this field (see ReviewContext).
function renderField(field, entry, onChange, changed = () => false) {
  if (field.row) {
    return (
      <div className="row-2" key={field.row.map((f) => f.key).join("-")}>
        {field.row.map((f) => renderField(f, entry, onChange, changed))}
      </div>
    );
  }
  const { key, present, ...props } = field;
  if (present) return <EndDateField key={key} {...props} changed={changed(key)} value={entry[key]} onChange={(v) => onChange(key, v)} />;
  return <Field key={key} {...props} changed={changed(key)} value={entry[key]} onChange={(v) => onChange(key, v)} />;
}

export const PRESENT = "Present";

// The end date of something still going on. "Present" is stored as the date
// itself, so the resume, old saves and a hand-typed "Present" all agree.
function EndDateField({ value, onChange, ...props }) {
  const current = value.trim().toLowerCase() === PRESENT.toLowerCase();
  return (
    <Field
      {...props}
      value={current ? PRESENT : value}
      onChange={onChange}
      disabled={current}
      aside={
        <label className="field-check">
          <input type="checkbox" checked={current} onChange={(e) => onChange(e.target.checked ? PRESENT : "")} />
          <span>Present</span>
        </label>
      }
    />
  );
}

// Earlier roles at the same company, under an experience entry. Each is a
// labelled group; adding one focuses its title, removing one returns focus to
// the add button, so keyboard users never lose their place.
function RolesEditor({ fields, roles, onChange }) {
  const box = useRef(null);
  const focus = useRef(null);
  useLayoutEffect(() => {
    const f = focus.current;
    focus.current = null;
    if (f === "add") box.current?.querySelector(".btn-role-add")?.focus();
    else if (f !== null) box.current?.querySelectorAll(".role")[f]?.querySelector("input")?.focus();
  });
  const set = (list) => onChange(list);
  return (
    <div className="roles" ref={box}>
      {roles.map((role, r) => (
        <fieldset className="role" key={r} aria-label={`Earlier role ${r + 1} at this company`}>
          <div className="entry-head">
            <span className="entry-title role-title">Earlier role {r + 1}</span>
            <button
              type="button"
              className="icon-btn icon-btn-danger"
              aria-label={`Remove earlier role ${r + 1}`}
              data-tip="Remove role"
              onClick={() => {
                focus.current = "add";
                set(roles.filter((_, k) => k !== r));
              }}
            >
              <Icon name="trash" />
            </button>
          </div>
          <div className="cells">
            {fields.map((field) => renderField(field, role, (key, value) => set(roles.map((x, k) => (k === r ? { ...x, [key]: value } : x)))))}
          </div>
        </fieldset>
      ))}
      <button
        type="button"
        className="btn btn-ghost btn-role-add"
        onClick={() => {
          focus.current = roles.length;
          set([...roles, blankRole()]);
        }}
      >
        <Icon name="plus" />
        Add an earlier role at this company
      </button>
    </div>
  );
}

// Generic editor for a list of entries (experience, education, projects, certificates).
//
// Entries are keyed by position, so after a move or a removal each block's DOM
// node shows different content. FLIP makes that legible: note where every block
// was, let React re-render, then slide each one from where its content used to
// be. Nothing animates when the action came from the keyboard.
// `children` render between the heading and the entries (a custom section's title).
// `place`: where these entries sit in the resume ("experience",
// "custom.<id>.entries"), to mark the ones an agent changed.
function EntryListEditor({ config, entries, onChange, onAdd, onRemove, onMove, number, children, place }) {
  const places = useChanged();
  const cards = useRef([]);
  const pending = useRef(null); // { animate, pairs: [[newIndex, oldTop]], options, focus }
  const removing = useRef(false);
  const [fresh, setFresh] = useState(-1); // index of a block just added with the pointer

  const tops = () => cards.current.map((el) => el?.getBoundingClientRect().top);

  useLayoutEffect(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    if (p.animate) flip(p.pairs.map(([i, top]) => [cards.current[i], top]), p.options);
    p.focus?.();
  });

  const move = (index, step, e) => {
    const to = index + step;
    const before = tops();
    pending.current = {
      animate: !fromKeyboard(e),
      // The moved block travels; its neighbour makes way.
      pairs: [
        [index, before[to]],
        [to, before[index]],
      ],
      options: { duration: 260 },
      // Focus follows the entry, so pressing again keeps moving the same one.
      focus: () => {
        const card = cards.current[to];
        const same = card?.querySelector(`[data-move="${step}"]`);
        (same && !same.disabled ? same : card?.querySelector("[data-move]:not(:disabled)"))?.focus();
      },
    };
    onMove(index, step);
  };

  const remove = (index, e) => {
    if (removing.current) return;
    const el = cards.current[index];
    const commit = () => {
      const before = tops();
      // Blocks below close the gap: content from block k now lives in block k - 1.
      pending.current = {
        animate: !fromKeyboard(e),
        pairs: entries.slice(index + 1).map((_, k) => [index + k, before[index + k + 1]]),
        options: { duration: 220, easing: EASE_OUT },
      };
      flushSync(() => onRemove(index));
    };
    if (fromKeyboard(e) || !canAnimate(el) || entries.length === 1) {
      commit();
      return;
    }
    // Exit is quicker than the entrance (150ms vs 240ms) and never goes to nothing.
    removing.current = true;
    const exit = el.animate(
      reducedMotion()
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [
            { opacity: 1, transform: "scale(1)" },
            { opacity: 0, transform: "scale(0.98)" },
          ],
      { duration: 150, easing: EASE_OUT, fill: "forwards" }
    );
    const done = () => {
      commit();
      exit.cancel();
      removing.current = false;
    };
    exit.finished.then(done, done);
  };

  const add = (e) => {
    const index = entries.length;
    setFresh(fromKeyboard(e) ? -1 : index);
    pending.current = {
      animate: false,
      pairs: [],
      focus: () => cards.current[index]?.querySelector("input, textarea")?.focus(),
    };
    onAdd();
  };

  return (
    <>
      <SectionHead title={config.title} hint={config.hint} number={number} />
      <div className="stack">
        {children}
        {entries.map((entry, index) => {
          const title = entry[config.titleKey];
          return (
            <section
              className={index === fresh ? "entry is-fresh" : "entry"}
              data-changed={(place && places.has(`${place}.${index}`)) || undefined}
              key={index}
              ref={(el) => (cards.current[index] = el)}
              aria-label={`${config.noun} ${index + 1}`}
            >
              <div className="entry-head">
                <span className="entry-index">{index + 1}</span>
                <span className={title ? "entry-title" : "entry-title is-empty"}>
                  {title || `New ${config.noun}`}
                </span>
                {entries.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Move ${config.noun} ${index + 1} up`}
                      data-tip="Move up"
                      data-move="-1"
                      disabled={index === 0}
                      onClick={(e) => move(index, -1, e)}
                    >
                      <Icon name="up" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Move ${config.noun} ${index + 1} down`}
                      data-tip="Move down"
                      data-move="1"
                      disabled={index === entries.length - 1}
                      onClick={(e) => move(index, 1, e)}
                    >
                      <Icon name="down" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="icon-btn icon-btn-danger"
                  aria-label={`Remove ${config.noun} ${index + 1}`}
                  data-tip="Remove"
                  onClick={(e) => remove(index, e)}
                >
                  <Icon name="trash" />
                </button>
              </div>
              <div className="cells">
                {config.fields.map((field) =>
                  renderField(field, entry, (key, value) => onChange(index, key, value), (key) => Boolean(place) && places.has(`${place}.${index}.${key}`))
                )}
              </div>
              {config.roleFields && (
                <RolesEditor fields={config.roleFields} roles={entry.roles ?? []} onChange={(roles) => onChange(index, "roles", roles.length ? roles : undefined)} />
              )}
            </section>
          );
        })}
        <button type="button" className="btn btn-add" onClick={add}>
          <Icon name="plus" />
          Add {config.noun}
        </button>
      </div>
    </>
  );
}

export default EntryListEditor;
