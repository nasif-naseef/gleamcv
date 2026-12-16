// Style ideas from a seed (the editor's "Style ideas", app/src/resume/deal.js):
// deal a hand of whole looks, re-roll it the same, safer or bolder, steer it in
// plain words, and put a card on a resume, as it is or with a change.
import { readFile, writeFile } from "node:fs/promises";
import { checkOut } from "./out.js";
import { BACKUP_FORMAT, LEGACY_BACKUP_FORMATS, REGISTERS, applyCard, changeCard, dealStyles, newSeed, normalizeResume } from "../dist/model.js";
import { ResumeFileError, parseResumeText } from "./resume-file.js";

export const REGISTER_IDS = REGISTERS.map((r) => r.id);

// A hand of five: dealt, pick, two challengers, the usual. No seed: a new one,
// returned so it can be dealt again.
export function deal({ seed, round = 0, register = "plain", steer = "", exclude = [], mode = "professional" } = {}) {
  if (!REGISTER_IDS.includes(register)) throw new RangeError(`Unknown register: ${register}. Use ${REGISTER_IDS.join(", ")}.`);
  return dealStyles({ seed: seed || newSeed(), round, register, steer, exclude, mode });
}

// The card, changed as the words ask ("darker, in a serif"). Unused words come back.
function changed(card, change) {
  if (!change?.trim()) return { card, unknown: [] };
  return changeCard(card, change);
}

// The resume with the card's look on it: its template, and its colours, font
// and spacing as changes to that template (kept with it, resettable).
export function applyStyle(resume, card, { change } = {}) {
  const { card: chosen, unknown } = changed(card, change);
  const applied = normalizeResume(applyCard(normalizeResume(resume), chosen));
  if (applied.theme.template !== chosen?.template) throw new RangeError(`Unknown template "${chosen?.template}". Deal a card with deal_styles and pass it as it came.`);
  return unknown.length ? { ...applied, unusedChangeWords: unknown } : applied;
}

// Writes the card's look into the file at `path` (or `out`), keeping the rest.
export async function applyStyleFile(path, card, { out = path, change, beforeWrite } = {}) {
  checkOut(out, ".json", "The resume file");
  const text = await readFile(path, "utf8");
  const { resume, format } = parseResumeText(text);
  if (format === "jsonresume") throw new ResumeFileError("Can't write a style into a JSON Resume file: it has no place for it. Import it into Shortlist first.");
  const { theme, unusedChangeWords } = applyStyle(resume, card, { change });
  const data = JSON.parse(text);
  const holder = data.format === BACKUP_FORMAT || LEGACY_BACKUP_FORMATS.includes(data.format) ? data.resume : data;
  holder.theme = theme;
  const version = beforeWrite ? await beforeWrite() : null;
  await writeFile(out, JSON.stringify(data, null, 2) + "\n");
  return { out, theme, ...(version ? { version } : {}), ...(unusedChangeWords ? { unusedChangeWords } : {}) };
}
