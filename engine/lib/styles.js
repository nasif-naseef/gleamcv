// Style ideas from a seed (the editor's "Style ideas", app/src/resume/seed.js):
// deal a hand of looks, re-roll, steer with nudges, and put one on a resume.
import { readFile, writeFile } from "node:fs/promises";
import { checkOut } from "./out.js";
import { BACKUP_FORMAT, LEGACY_BACKUP_FORMATS, NUDGES, applyCard, dealStyles, newSeed, normalizeResume } from "../dist/model.js";
import { ResumeFileError, parseResumeText } from "./resume-file.js";

export const NUDGE_IDS = NUDGES.map((n) => n.id);

// A hand of `count` looks. No seed: a new one, returned so it can be dealt again.
export function deal({ seed, round = 0, nudges = [], exclude = [], mode = "professional", count = 3 } = {}) {
  const unknown = nudges.filter((n) => !NUDGE_IDS.includes(n));
  if (unknown.length) throw new RangeError(`Unknown nudge: ${unknown.join(", ")}. Use ${NUDGE_IDS.join(", ")}.`);
  return dealStyles({ seed: seed || newSeed(), round, nudges, exclude, mode, count });
}

// The resume with the card's look on it: its template, and its colours, font
// and spacing as changes to that template (kept with it, resettable).
export function applyStyle(resume, card) {
  const applied = normalizeResume(applyCard(normalizeResume(resume), card));
  if (applied.theme.template !== card?.template) throw new RangeError(`Unknown template "${card?.template}". Deal a card with deal_styles and pass it as it came.`);
  return applied;
}

// Writes the card's look into the file at `path` (or `out`), keeping the rest.
export async function applyStyleFile(path, card, { out = path } = {}) {
  checkOut(out, ".json", "The resume file");
  const text = await readFile(path, "utf8");
  const { resume, format } = parseResumeText(text);
  if (format === "jsonresume") throw new ResumeFileError("Can't write a style into a JSON Resume file: it has no place for it. Import it into Shortlist first.");
  const { theme } = applyStyle(resume, card);
  const data = JSON.parse(text);
  const holder = data.format === BACKUP_FORMAT || LEGACY_BACKUP_FORMATS.includes(data.format) ? data.resume : data;
  holder.theme = theme;
  await writeFile(out, JSON.stringify(data, null, 2) + "\n");
  return { out, theme };
}
