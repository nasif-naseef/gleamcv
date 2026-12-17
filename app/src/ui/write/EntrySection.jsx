import { useId } from "react";
import { useApp } from "../context";
import { Area, Field, TwoUp } from "../controls";
import { isCustom } from "../../resume/model";
import Dates from "./Dates";
import Entries from "./Entries";
import Examples from "./Examples";
import { guide } from "./guidance";

const LEVELS = ["Native", "Fluent", "Professional", "Conversational", "Basic"];

// A native list: it works with every keyboard and screen reader and opens a picker on a phone.
function Pick({ label, value, options, onChange }) {
  const id = useId();
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choose one</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
        {value && !options.includes(value) && <option>{value}</option>}
      </select>
    </div>
  );
}

// The editors for every section made of entries. Each is a list of cards (Entries.jsx) with that
// section's fields; the wording follows the audience (guidance.js).
const EDITORS = {
  education: {
    noun: "school",
    fallback: "New school",
    add: "Add another school",
    remove: "Remove this school",
    title: (e) => e.school,
    detail: (e) => e.course,
    fields: (item, { change, hint, mode }) => {
      const g = guide("highlights", mode);
      return (
        <>
          <TwoUp>
            <Field label="School" placeholder="University of Leeds" hint={hint} value={item.school} onChange={(v) => change("school", v)} data-field="school" />
            <Field label="Course" placeholder="BSc Economics" value={item.course} onChange={(v) => change("course", v)} data-field="course" />
          </TwoUp>
          <Dates entry={item} onChange={change} still="I still study here" hint="Not finished? Write the date you expect to finish in Ended." />
          <Area label={g.label} hint={g.help} placeholder={g.placeholder} value={item.ach} onChange={(v) => change("ach", v)} />
          <Examples examples={g.examples} />
        </>
      );
    },
  },
  projects: {
    noun: "project",
    fallback: "New project",
    add: "Add another project",
    remove: "Remove this project",
    title: (e) => e.name,
    detail: (e) => e.tech,
    fields: (item, { change, hint, mode }) => {
      const g = guide("projectText", mode);
      return (
        <>
          <Field label="Project name" placeholder="Study timetable" hint={hint} value={item.name} onChange={(v) => change("name", v)} data-field="name" />
          <TwoUp>
            <Field label="Link" type="url" placeholder="github.com/you/project" value={item.link} onChange={(v) => change("link", v)} />
            <Field label="Made with" placeholder="React, Node" value={item.tech} onChange={(v) => change("tech", v)} />
          </TwoUp>
          <Area label={g.label} hint={g.help} placeholder={g.placeholder} value={item.desc} onChange={(v) => change("desc", v)} />
          <Examples examples={g.examples} />
        </>
      );
    },
  },
  certificates: {
    noun: "certificate",
    fallback: "New certificate",
    add: "Add another certificate",
    remove: "Remove this certificate",
    title: (e) => e.name,
    detail: (e) => e.certified,
    fields: (item, { change, hint }) => (
      <>
        <Field label="Certificate" placeholder="AWS Certified Developer" hint={hint} value={item.name} onChange={(v) => change("name", v)} data-field="name" />
        <TwoUp>
          <Field label="Given by" placeholder="Amazon Web Services" value={item.certified} onChange={(v) => change("certified", v)} />
          <Field label="Link" type="url" placeholder="verify.example.com/you" value={item.link} onChange={(v) => change("link", v)} />
        </TwoUp>
        <Area label="Details" hint="The level, and the year." placeholder="Associate level, 2024." value={item.desc} onChange={(v) => change("desc", v)} />
      </>
    ),
  },
  volunteering: {
    noun: "volunteer role",
    fallback: "New volunteer role",
    add: "Add another role",
    remove: "Remove this role",
    title: (e) => e.role,
    detail: (e) => e.org,
    fields: (item, { change, hint }) => (
      <>
        <TwoUp>
          <Field label="Role" placeholder="Mentor" hint={hint} value={item.role} onChange={(v) => change("role", v)} data-field="role" />
          <Field label="Organisation" placeholder="Code Club" value={item.org} onChange={(v) => change("org", v)} />
        </TwoUp>
        <Dates entry={item} onChange={change} still="I still do this" />
        <Area label="What did you do?" hint="One line per point." placeholder="Ran weekly coding sessions for twenty children." value={item.desc} onChange={(v) => change("desc", v)} />
      </>
    ),
  },
  languages: {
    noun: "language",
    fallback: "New language",
    add: "Add another language",
    remove: "Remove this language",
    title: (e) => e.name,
    detail: (e) => e.level,
    fields: (item, { change }) => (
      <TwoUp>
        <Field label="Language" placeholder="Spanish" value={item.name} onChange={(v) => change("name", v)} data-field="name" />
        <Pick label="How well?" value={item.level} options={LEVELS} onChange={(v) => change("level", v)} />
      </TwoUp>
    ),
  },
  references: {
    noun: "reference",
    fallback: "New reference",
    add: "Add another reference",
    remove: "Remove this reference",
    title: (e) => e.name,
    detail: (e) => e.relation,
    fields: (item, { change, hint }) => (
      <>
        <TwoUp>
          <Field label="Name" placeholder="Alex Morgan" hint={hint} value={item.name} onChange={(v) => change("name", v)} data-field="name" />
          <Field label="Role and company" placeholder="Engineering Manager, Acme" value={item.relation} onChange={(v) => change("relation", v)} />
        </TwoUp>
        <TwoUp>
          <Field label="Email" type="email" placeholder="alex@example.com" value={item.email} onChange={(v) => change("email", v)} />
          <Field label="Phone" type="tel" placeholder="+1 555 0100" value={item.phone} onChange={(v) => change("phone", v)} />
        </TwoUp>
      </>
    ),
  },
  custom: {
    noun: "entry",
    fallback: "New entry",
    add: "Add another entry",
    remove: "Remove this entry",
    title: (e) => e.title,
    detail: (e) => e.subtitle,
    fields: (item, { change, hint }) => (
      <>
        <TwoUp>
          <Field label="Title" placeholder="Designing calm interfaces" hint={hint} value={item.title} onChange={(v) => change("title", v)} data-field="title" />
          <Field label="Subtitle" placeholder="Talk at FrontendConf" value={item.subtitle} onChange={(v) => change("subtitle", v)} />
        </TwoUp>
        <Dates entry={item} onChange={change} still="This is still going" start="From" end="To" />
        <Area label="Details" hint="One line per point." value={item.desc} onChange={(v) => change("desc", v)} />
      </>
    ),
  },
};

// The cards of one entry section ("education", "projects", "languages", or a custom section's id).
export default function EntrySection({ section }) {
  const app = useApp();
  const mode = app.resume.mode;
  const editor = EDITORS[isCustom(section) ? "custom" : section];
  const { fields, ...props } = editor;
  return (
    <Entries section={section} {...props}>
      {(item, extra) => fields(item, { ...extra, mode })}
    </Entries>
  );
}
