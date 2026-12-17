import { useLayoutEffect, useRef } from "react";
import { useApp } from "../context";
import { Area, Field, TextButton, TwoUp } from "../controls";
import { blankRole } from "../../resume/model";
import AskAi from "../write/AskAi";
import Dates from "../write/Dates";
import Entries from "../write/Entries";
import Examples from "../write/Examples";
import { exampleFor } from "../write/example";
import { guide } from "../write/guidance";
import WriteFrame from "./WriteFrame";

export { PRESENT } from "../write/Dates";

// Earlier roles at the same company (a promotion). The fields above them are
// the latest role. Adding one focuses its title; removing one returns focus
// to the add button, so nobody loses their place.
function Roles({ roles, onChange, points }) {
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
          <Area label={points.label} value={role.expdesc} onChange={(v) => set(roles.map((x, k) => (k === r ? { ...x, expdesc: v } : x)))} />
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
  const points = guide("points", app.resume.mode);
  const lead = guide("experience", app.resume.mode);
  const example = exampleFor(app.resume.mode).experience[0];
  return (
    <WriteFrame section="experience" lede={lead.help}>
      <Entries section="experience" noun="job" fallback="New job" add="Add another job" remove="Remove this job" title={(e) => e.postname} detail={(e) => e.company}>
        {(item, { change, hint }) => (
          <>
            <Field label="Job title" placeholder={example.postname} hint={hint} value={item.postname} onChange={(v) => change("postname", v)} data-field="postname" />
            <Field label="Company" placeholder={example.company} value={item.company} onChange={(v) => change("company", v)} data-field="company" />
            <Dates entry={item} onChange={change} />
            <Area label={points.label} hint={points.help} placeholder={points.placeholder} value={item.expdesc} onChange={(v) => change("expdesc", v)} />
            <Examples examples={points.examples} />
            <AskAi kind="experience" data={item} />
            <Roles roles={item.roles ?? []} points={points} onChange={(roles) => change("roles", roles.length ? roles : undefined)} />
          </>
        )}
      </Entries>
    </WriteFrame>
  );
}
