import { useLayoutEffect, useRef, useState } from "react";
import { useApp } from "../context";
import { Area, Button, Field, ListRow, Notice, Switch, TextButton, TwoUp } from "../controls";
import { Icon } from "../icons";
import { copyText } from "../clipboard";
import { blankRole } from "../../resume/model";
import { EASE_OUT, canAnimate, flip, fromKeyboard, reducedMotion } from "../../motion/motion";
import WriteFrame from "./WriteFrame";
import "./write-experience.css";
import { experiencePrompt } from "./askAi";

// "Present" is stored as the end date itself, so the page, old saves and a
// hand-typed "Present" all agree.
export const PRESENT = "Present";
const isPresent = (to) => to.trim().toLowerCase() === PRESENT.toLowerCase();

const label = (entry) => entry.postname.trim() || "New job";

// The two dates of a job or an earlier role. "I still work here" turns the end
// date into Present and locks it; turning it off clears it.
function Dates({ entry, onChange, prefix = "" }) {
  const current = isPresent(entry.to);
  return (
    <>
      <TwoUp>
        <Field label="Started" placeholder="Apr 2022" value={entry.from} onChange={(v) => onChange("from", v)} data-field={`${prefix}from`} />
        <Field label="Ended" placeholder="Mar 2024" value={current ? PRESENT : entry.to} disabled={current} onChange={(v) => onChange("to", v)} data-field={`${prefix}to`} />
      </TwoUp>
      <Switch label="I still work here" checked={current} onChange={(on) => onChange("to", on ? PRESENT : "")} />
    </>
  );
}

// Earlier roles at the same company (a promotion). The fields above them are
// the latest role. Adding one focuses its title; removing one returns focus
// to the add button, so nobody loses their place.
function Roles({ roles, onChange }) {
  const box = useRef(null);
  const focus = useRef(null);
  useLayoutEffect(() => {
    const f = focus.current;
    focus.current = null;
    if (f === "add") box.current?.querySelector("[data-add-role]")?.focus();
    else if (f !== null) box.current?.querySelectorAll("[data-role]")[f]?.querySelector("input")?.focus();
  });
  const set = (list) => onChange(list);
  return (
    <div className="roles" ref={box}>
      {roles.map((role, r) => (
        <fieldset className="role" key={r} data-role>
          <legend>Earlier role {r + 1} at this company</legend>
          <Field label="Job title" placeholder="Product Manager" value={role.postname} onChange={(v) => set(roles.map((x, k) => (k === r ? { ...x, postname: v } : x)))} />
          <Dates entry={role} prefix={`role${r}-`} onChange={(key, value) => set(roles.map((x, k) => (k === r ? { ...x, [key]: value } : x)))} />
          <Area label="What changed because of you?" value={role.expdesc} onChange={(v) => set(roles.map((x, k) => (k === r ? { ...x, expdesc: v } : x)))} />
          <TextButton
            icon="trash"
            className="danger"
            aria-label={`Remove earlier role ${r + 1}`}
            onClick={() => {
              focus.current = "add";
              set(roles.filter((_, k) => k !== r));
            }}
          >
            Remove this role
          </TextButton>
        </fieldset>
      ))}
      <TextButton
        icon="plus"
        data-add-role
        onClick={() => {
          focus.current = roles.length;
          set([...roles, blankRole()]);
        }}
      >
        Add an earlier role at this company
      </TextButton>
    </div>
  );
}

export default function View() {
  const app = useApp();
  const { resume } = app;
  const entries = resume.experience;
  const [open, setOpen] = useState(0);
  const [prompt, setPrompt] = useState(null); // the text to copy by hand, when copying failed
  const list = useRef(null);
  const pending = useRef(null); // what to do after the next render: flip, focus
  const at = Math.min(open, entries.length - 1);

  const tops = () => [...list.current.querySelectorAll("[data-entry]")].map((el) => el.getBoundingClientRect().top);
  useLayoutEffect(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    if (p.flip) flip(p.flip.map(([i, top]) => [list.current.querySelectorAll("[data-entry]")[i], top]), { duration: 260 });
    p.focus?.();
  });

  const entry = entries[at];
  const change = (field, value) => app.updateEntry("experience", at, field, value);

  const select = (index) => setOpen(index === at ? -1 : index);

  const add = () => {
    pending.current = { focus: () => list.current.querySelector("[data-entry][data-open] input")?.focus() };
    app.addEntry("experience");
    setOpen(entries.length);
  };

  const remove = (index, e) => {
    const el = list.current.querySelectorAll("[data-entry]")[index];
    const commit = () => {
      pending.current = { focus: () => list.current.querySelectorAll("[data-entry]")[Math.min(index, entries.length - 2)]?.querySelector("button")?.focus() };
      app.removeEntry("experience", index);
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
      // Focus follows the entry, so pressing again keeps moving the same one.
      focus: () => {
        const card = list.current.querySelectorAll("[data-entry]")[to];
        const same = card?.querySelector(`[data-move="${step}"]`);
        (same && !same.disabled ? same : card?.querySelector("[data-move]:not(:disabled)"))?.focus();
      },
    };
    app.moveEntry("experience", index, step);
    setOpen(to);
  };

  const ask = async () => {
    const text = experiencePrompt(entry);
    const ok = await copyText(text);
    setPrompt(ok ? null : text);
    app.toast(ok ? "Copied. Paste it into your AI." : "Could not copy. The text is below.");
  };

  return (
    <WriteFrame section="experience">
      <ul className="entries" ref={list}>
          {entries.map((item, index) => {
            const isOpen = index === at;
            return (
              <li key={index} className="entry" data-entry data-open={isOpen || undefined} data-changed={app.review.places.has(`experience.${index}`) || undefined}>
                <ListRow
                  title={label(item)}
                  detail={item.company.trim()}
                  expanded={isOpen}
                  aria-label={`${label(item)}${item.company.trim() ? `, ${item.company.trim()}` : ""}`}
                  trailing={
                    <>
                      {app.review.places.has(`experience.${index}`) && <span className="tag">Changed by your AI</span>}
                      <Icon name={isOpen ? "up" : "down"} size={18} />
                    </>
                  }
                  onClick={() => select(index)}
                />
                {isOpen && (
                  <div className="entry-body">
                    <TwoUp>
                      <Field label="Job title" placeholder="Senior Product Manager" value={item.postname} onChange={(v) => change("postname", v)} data-field="postname" />
                      <Field label="Company" placeholder="Ledgerline" value={item.company} onChange={(v) => change("company", v)} data-field="company" />
                    </TwoUp>
                    <Dates entry={item} onChange={change} />
                    <Area label="What changed because of you?" hint="One line per point: what you did, then the result." placeholder={"Cut failed payments by 31% with smart retries.\nLaunched self-serve sign-up."} value={item.expdesc} onChange={(v) => change("expdesc", v)} />
                    <TextButton icon="spark" onClick={ask}>
                      Ask your AI about this
                    </TextButton>
                    <Roles roles={item.roles ?? []} onChange={(roles) => change("roles", roles.length ? roles : undefined)} />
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
                      <TextButton icon="trash" className="danger" onClick={(e) => remove(index, e)}>
                        Remove this job
                      </TextButton>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
      </ul>
      {prompt && (
        <Notice title="Copy this and paste it into your AI">
          <textarea className="input prompt-text" readOnly rows={6} value={prompt} aria-label="The prompt for your AI" onFocus={(e) => e.target.select()} />
        </Notice>
      )}
      <TextButton icon="plus" onClick={add}>
        Add another job
      </TextButton>
    </WriteFrame>
  );
}
