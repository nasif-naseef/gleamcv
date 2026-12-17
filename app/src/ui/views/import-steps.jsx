import { Area, Field, Switch, TwoUp } from "../controls";

// The fields of each kind of part, in the order the page shows them. `unread` marks come from the reader:
// a field it expected and could not find says "We couldn't read this" until something is typed.
export const UNREAD = "We couldn't read this";

const ENTRY_FIELDS = {
  experience: [["postname", "Job title"], ["company", "Company"], ["from", "Started"], ["to", "Ended"], ["expdesc", "What you did", "area"]],
  volunteering: [["role", "Role"], ["org", "Organisation"], ["from", "Started"], ["to", "Ended"], ["desc", "What you did", "area"]],
  education: [["school", "School"], ["course", "Course or degree"], ["from", "Started"], ["to", "Ended"], ["ach", "Anything else worth saying", "area"]],
  projects: [["name", "Project name"], ["link", "Link"], ["tech", "Made with"], ["desc", "What it is", "area"]],
  certificates: [["name", "Certificate"], ["link", "Link"], ["certified", "When"], ["desc", "Details", "area"]],
  languages: [["name", "Language"], ["level", "How well"]],
  custom: [["title", "Title"], ["subtitle", "Subtitle"], ["from", "Started"], ["to", "Ended"], ["desc", "Details", "area"]],
};
const PAIRS = [["from", "to"]];

const CONTACT = [
  ["name", "Your name", "name"],
  ["subtitle", "What you do", null],
  ["email", "Email", "email"],
  ["contact", "Phone", "tel"],
  ["address", "Where you live", null],
  ["linkedin", "LinkedIn", "url"],
  ["github", "GitHub", "url"],
  ["portfolio", "Website", "url"],
];
const CONTACT_EXPECTED = ["name", "email"];

const LIST_LABEL = { skills: "Your skills, one on each line", interests: "Your interests, one on each line", achievements: "Your achievements, one on each line" };

// One field, with the "couldn't read" ring when the reader expected it and it is still empty.
function Box({ label, value, unread, onChange, area, type, autoComplete }) {
  const missing = unread && !value.trim();
  if (area) return <Area label={label} value={value} onChange={onChange} placeholder={missing ? UNREAD : undefined} data-unread={missing ? "" : undefined} />;
  return (
    <Field
      label={label}
      value={value}
      onChange={onChange}
      type={type === "name" ? "text" : (type ?? "text")}
      autoComplete={autoComplete}
      placeholder={missing ? UNREAD : undefined}
      data-unread={missing ? "" : undefined}
    />
  );
}

// The editable form for one step. `edit(fn)` changes a copy of the draft.
export function StepFields({ part, entry, edit }) {
  if (part.info) {
    return (
      <>
        {CONTACT.map(([key, label, type]) => (
          <Box
            key={key}
            label={label}
            type={type === "name" ? "text" : type}
            autoComplete={{ name: "off", email: "off", tel: "off" }[type] ?? "off"}
            value={part.info[key] ?? ""}
            unread={CONTACT_EXPECTED.includes(key)}
            onChange={(v) => edit((p) => void (p.info[key] = v))}
          />
        ))}
      </>
    );
  }
  if (part.text !== undefined) return <Area label="Summary" value={part.text} onChange={(v) => edit((p) => void (p.text = v))} />;
  if (part.tags) {
    return (
      <Area
        label={LIST_LABEL[part.id] ?? "One on each line"}
        value={part.tags.join("\n")}
        formatting={false}
        onChange={(v) => edit((p) => void (p.tags = v.split("\n").filter((t) => t.trim() !== "")))}
      />
    );
  }
  const fields = ENTRY_FIELDS[part.custom ? "custom" : part.id] ?? ENTRY_FIELDS.custom;
  const row = [];
  for (let i = 0; i < fields.length; i++) {
    const [key, label, kind] = fields[i];
    const pair = PAIRS.find(([a]) => a === key);
    const show = (k, l, kd) => (
      <Box
        key={k}
        label={l}
        area={kd === "area"}
        value={entry.fields[k] ?? ""}
        unread={entry.unread.includes(k)}
        onChange={(v) => edit((p, e) => void (p.entries[e].fields[k] = v))}
      />
    );
    if (pair && fields[i + 1]?.[0] === pair[1]) {
      row.push(
        <TwoUp key={key}>
          {show(key, label, kind)}
          {show(fields[i + 1][0], fields[i + 1][1], fields[i + 1][2])}
        </TwoUp>
      );
      i++;
    } else if (key === "name" && part.id === "languages") {
      row.push(
        <TwoUp key="pair">
          {show(key, label, kind)}
          {show("level", "How well")}
        </TwoUp>
      );
      i++;
    } else row.push(show(key, label, kind));
  }
  return <>{row}</>;
}

// The lines we could not place: tick the ones to keep on the page.
export function LeftoverLines({ lines, onToggle }) {
  return (
    <div className="import-lines">
      {lines.map((line, i) => (
        <Switch key={i} label={line.text} hint={`From: ${line.where}. Add it to my page.`} checked={line.keep} onChange={(on) => onToggle(i, on)} />
      ))}
    </div>
  );
}
