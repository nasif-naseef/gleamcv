import { Field, Switch, TwoUp } from "../controls";

// "Present" is stored as the end date itself, so the page, old saves and a
// hand-typed "Present" all agree.
export const PRESENT = "Present";
export const isPresent = (to) => to.trim().toLowerCase() === PRESENT.toLowerCase();

// The two dates of an entry. "I still work here" turns the end date into Present; turning it off clears
// it. The field stays editable (and keeps focus), so typing the word works as well as the switch;
// typing anything else turns the switch off.
export default function Dates({ entry, onChange, prefix = "", still = "I still work here", start = "Started", end = "Ended", hint }) {
  const current = isPresent(entry.to);
  return (
    <>
      <TwoUp>
        <Field label={start} placeholder="Apr 2022" value={entry.from} onChange={(v) => onChange("from", v)} data-field={`${prefix}from`} />
        <Field label={end} placeholder="Mar 2024" value={entry.to} onChange={(v) => onChange("to", v)} data-field={`${prefix}to`} />
      </TwoUp>
      <Switch label={still} hint={hint} checked={current} onChange={(on) => onChange("to", on ? PRESENT : "")} />
    </>
  );
}
