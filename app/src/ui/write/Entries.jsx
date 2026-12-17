import { useLayoutEffect, useRef, useState } from "react";
import { useApp } from "../context";
import { Button, ListRow, TextButton } from "../controls";
import { Icon } from "../icons";
import { EASE_OUT, canAnimate, flip, fromKeyboard, reducedMotion } from "../../motion/motion";
import { entriesOf, hasText } from "../../resume/model";
import { headOf } from "../../resume/entries";
import "./write.css";

// What to say under a title field when the card has words but no title. The page prints such a card
// headed by the line under the title (resume/entries.js headOf), so nothing is lost; the hint says so.
export function titleHint(item, section, noun) {
  // Dates alone ("I still work here" switched on) are not words yet: nothing to warn about.
  if (!hasText({ ...item, roles: undefined, from: undefined, to: undefined })) return undefined;
  const what = noun === "job" ? "job title" : noun === "volunteer role" ? "role" : noun === "entry" ? "title" : `${noun} name`;
  const key = { experience: "postname", education: "school", volunteering: "role", references: "name", custom: "title" }[section.startsWith("custom-") ? "custom" : section] ?? "name";
  if ((item[key] ?? "").trim()) return undefined;
  const head = headOf(item, section.startsWith("custom-") ? "custom" : section).title.trim();
  return head ? `Add a ${what}. Until then this prints under "${head}".` : `Add a ${what}, or this has no heading on the page.`;
}

// The list of entries of one section (jobs, schools, projects...): the open one shows its form, the
// others are rows. Adding, moving and removing keep focus where the person was (new entry: its first
// field; a move: the same button; a removal: the neighbour).
//
//   <Entries section="education" noun="school" fallback="New school" add="Add another school"
//            remove="Remove this school" title={(e) => e.school} detail={(e) => e.course}>
//     {(item, { change, index, hint }) => <fields />}
//   </Entries>
export default function Entries({ section, noun, fallback, add: addLabel, remove: removeLabel, title, detail, children }) {
  const app = useApp();
  const entries = entriesOf(app.resume, section);
  const [open, setOpen] = useState(0);
  const list = useRef(null);
  const pending = useRef(null); // what to do after the next render: flip, focus
  const at = Math.min(open, entries.length - 1);
  const label = (item) => title(item).trim() || fallback;

  const tops = () => [...list.current.querySelectorAll("[data-entry]")].map((el) => el.getBoundingClientRect().top);
  useLayoutEffect(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    if (p.flip) flip(p.flip.map(([i, top]) => [list.current.querySelectorAll("[data-entry]")[i], top]), { duration: 260 });
    p.focus?.();
  });

  const focusFirst = () => list.current.querySelector("[data-entry][data-open] input, [data-entry][data-open] textarea")?.focus();
  const change = (field, value) => app.updateEntry(section, at, field, value);

  // One is open at a time and shows its form where its row would be. The row that was pressed is gone,
  // so from the keyboard focus goes to the open entry's first field.
  const select = (index, e) => {
    if (fromKeyboard(e)) pending.current = { focus: focusFirst };
    setOpen(index);
  };

  const addEntry = () => {
    pending.current = { focus: focusFirst };
    app.addEntry(section);
    setOpen(entries.length);
  };

  const removeEntry = (index, e) => {
    const el = list.current.querySelectorAll("[data-entry]")[index];
    const commit = () => {
      // Focus goes to the neighbour's row or first field; if the list is now one blank entry, to that.
      pending.current = { focus: () => list.current.querySelectorAll("[data-entry]")[Math.max(0, Math.min(index, entries.length - 2))]?.querySelector("input, textarea, button")?.focus() };
      app.removeEntry(section, index);
      setOpen(Math.max(0, Math.min(index, entries.length - 2)));
    };
    // A short exit for the pointer; never for the keyboard.
    if (fromKeyboard(e) || !canAnimate(el) || entries.length === 1) return commit();
    const exit = el.animate(reducedMotion() ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.98)" }], { duration: 150, easing: EASE_OUT, fill: "forwards" });
    const done = () => {
      commit();
      exit.cancel();
    };
    exit.finished.then(done, done);
    return undefined;
  };

  const move = (index, step, e) => {
    const to = index + step;
    const before = tops();
    pending.current = {
      flip: fromKeyboard(e) ? null : [[index, before[to]], [to, before[index]]],
      // Focus follows the entry, so pressing again keeps moving the same one. When that button is
      // now disabled (it reached the end), the other move button gets focus rather than the page.
      focus: () => {
        const card = list.current.querySelectorAll("[data-entry]")[to];
        const same = card?.querySelector(`[data-move="${step}"]`);
        (same && !same.disabled ? same : card?.querySelector("[data-move]:not(:disabled)"))?.focus();
      },
    };
    app.moveEntry(section, index, step);
    setOpen(to);
  };

  // Where the review lists this entry: a section of the person's own is kept under custom.<id>.entries.
  const placeOf = (index) => (section.startsWith("custom-") ? `custom.${section}.entries.${index}` : `${section}.${index}`);
  return (
    <>
      <ul className="entries" ref={list}>
        {entries.map((item, index) => {
          const isOpen = index === at;
          const changed = app.review.places.has(placeOf(index));
          const bare = !title(item).trim() && hasText({ ...item, roles: undefined });
          return (
            <li key={index} className="entry" data-entry data-open={isOpen || undefined} data-changed={changed || undefined}>
              {!isOpen && (
                <ListRow
                  title={label(item)}
                  detail={detail(item).trim() || (bare ? "No title yet" : "")}
                  expanded={false}
                  aria-label={`${label(item)}${detail(item).trim() ? `, ${detail(item).trim()}` : ""}`}
                  trailing={
                    <>
                      {changed && <span className="tag">Changed by your AI</span>}
                      <Icon name="down" size={18} />
                    </>
                  }
                  onClick={(e) => select(index, e)}
                />
              )}
              {isOpen && (
                <div className="entry-body" role="group" aria-label={`${noun[0].toUpperCase()}${noun.slice(1)} ${index + 1} of ${entries.length}`}>
                  {changed && <span className="tag">Changed by your AI</span>}
                  {children(item, { change, index, hint: titleHint(item, section, noun) })}
                  <div className="entry-tools" role="group" aria-label={`${label(item)}: order and removal`}>
                    {entries.length > 1 && (
                      <>
                        <Button variant="line" icon="up" data-move="-1" disabled={index === 0} onClick={(e) => move(index, -1, e)}>
                          Move up
                        </Button>
                        <Button variant="line" icon="down" data-move="1" disabled={index === entries.length - 1} onClick={(e) => move(index, 1, e)}>
                          Move down
                        </Button>
                      </>
                    )}
                    <TextButton icon="trash" className="danger" onClick={(e) => removeEntry(index, e)}>
                      {removeLabel}
                    </TextButton>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <TextButton icon="plus" onClick={addEntry}>
        {addLabel}
      </TextButton>
    </>
  );
}
