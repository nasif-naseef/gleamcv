// Changes a resume's page settings (text size, spacing, margins, header alignment, photo, paper),
// checked against the list the editor's Look screen uses (app/src/resume/settings.js). The engine's
// set_page_settings tool and the library use it.
import { readFile } from "node:fs/promises";
import { PAGE_SETTINGS, getTemplate, normalizeResume, sizeAllowed } from "../dist/model.js";
import { checkOut } from "./out.js";
import { parseResumeText } from "./resume-file.js";
import { writeTheme } from "./theme-file.js";

export class SettingsError extends RangeError {}

// The settings and their values, as one line each, for a tool's description.
export const settingsGuide = () =>
  Object.entries(PAGE_SETTINGS)
    .map(([key, s]) => `${key} (${s.label.toLowerCase()}): ${s.shown.map((v) => `${v}${s.labels[v].toLowerCase() !== v ? ` (${s.labels[v].toLowerCase()})` : ""}`).join(", ")}`)
    .join("; ");

// Checks `settings` ({ spacing: "compact", ... }) for this resume: every key a page setting, every value
// one it allows, and the small text size only where the editor offers it. Returns only what changes.
export function checkSettings(resume, settings = {}) {
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) throw new SettingsError("Give settings as an object, for example { \"spacing\": \"compact\" }.");
  const problems = [];
  const change = {};
  const look = getTemplate(resume).look;
  for (const [key, value] of Object.entries(settings)) {
    const setting = PAGE_SETTINGS[key];
    if (!setting) problems.push(`"${key}" is not a page setting. The settings are ${Object.keys(PAGE_SETTINGS).join(", ")}.`);
    else if (!setting.values.includes(value)) problems.push(`${key} can't be "${value}". Use ${setting.shown.join(", ")}.`);
    else if (key === "size" && !sizeAllowed(look, value)) problems.push(`This template can't use the small text size: its text would print under 9.5pt.`);
    else if (resume.theme[key] !== value) change[key] = value;
  }
  if (problems.length) throw new SettingsError(problems.join(" "));
  return change;
}

// The resume with the settings on. `changed` lists only what moved.
export function setSettings(resume, settings) {
  const changed = checkSettings(resume, settings);
  return { changed, resume: normalizeResume({ ...resume, theme: { ...resume.theme, ...changed } }) };
}

// Writes the settings into the resume file at `path` (or `out`), keeping everything else in it.
export async function setSettingsFile(path, settings, { out = path, beforeWrite } = {}) {
  checkOut(out, ".json", "The resume file");
  const text = await readFile(path, "utf8");
  const { resume, format } = parseResumeText(text);
  const changed = checkSettings(resume, settings);
  if (!Object.keys(changed).length) return { out, changed };
  const version = await writeTheme(out, { text, format, resume }, changed, { beforeWrite, what: "page settings" });
  return { out, changed, ...(version ? { version } : {}) };
}
