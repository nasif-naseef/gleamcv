// Writes page options into a resume file's own JSON, keeping everything else in it as written.
// Used by fit (fit.js) and by set_page_settings (settings.js).
import { writeFile } from "node:fs/promises";
import { BACKUP_FORMAT, LEGACY_BACKUP_FORMATS, STYLE_KEYS } from "../dist/model.js";
import { ResumeFileError } from "./resume-file.js";

// `text` is the file as read, `format` what parseResumeText said it is, `resume` the resume as read
// (normalised) and `theme` the options to write. Resolves with the version beforeWrite kept, if any.
export async function writeTheme(out, { text, format, resume }, theme, { beforeWrite, what = "page options" } = {}) {
  if (format === "jsonresume") throw new ResumeFileError(`Can't write ${what} into a JSON Resume file: it has no place for them. Import it into GleamCV first.`);
  const data = JSON.parse(text);
  const holder = data.format === BACKUP_FORMAT || LEGACY_BACKUP_FORMATS.includes(data.format) ? data.resume : data;
  const own = holder.theme ?? {};
  // The file is read through the template's look: one that names a template and no style of its
  // own wears that template's, and one whose style was made for another template takes this one's
  // on reading. Written as a bare page option, either would read back in another look (the default
  // colours and font, or the template's own spacing), so the look it was read in goes with it.
  const settled = own.styledFor === resume.theme.styledFor && STYLE_KEYS.some((k) => k in own);
  const look = settled ? {} : Object.fromEntries([...STYLE_KEYS, "styledFor", "styles"].filter((k) => resume.theme[k] !== undefined).map((k) => [k, resume.theme[k]]));
  holder.theme = { ...own, ...look, ...theme };
  const version = beforeWrite ? await beforeWrite() : null;
  await writeFile(out, JSON.stringify(data, null, 2) + "\n");
  return version;
}
