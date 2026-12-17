// Where the local MCP tools may read and write. Paths come from agents, which
// may be reading text other people wrote, so every write lands inside the
// resume folder (symlinks resolved) or the one extra folder the person named
// with GLEAMCV_OUT_DIR. The command line, run by the person, is not guarded.
// What a tool reads goes to the assistant, and so to its provider: the tools' texts say so.
import { lstat, mkdir, open, readFile, readlink, realpath, stat } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { extname } from "node:path";
import { setting } from "./env.js";
import { parseResumeText } from "./resume-file.js";

export class PathError extends Error {}

const META_DIR = ".shortlist";

async function real(path) {
  try {
    return await realpath(path);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

// The real path of `path`, whether or not it exists yet: the deepest existing
// ancestor is resolved through symlinks and the rest is appended. A link whose
// target does not exist yet (a dangling link) is followed too, so a write
// through it is judged by where it would land.
export async function resolveReal(path, hops = 0) {
  if (hops > 40) throw new PathError(`"${path}" has too many links in it.`);
  const rest = [];
  let at = resolve(path);
  for (;;) {
    const found = await real(at);
    if (found !== null) return join(found, ...rest);
    let link = null;
    try {
      link = await readlink(at);
    } catch {
      // Not a link (or not there at all): look one folder up.
    }
    if (link !== null) return resolveReal(join(resolve(dirname(at), link), ...rest), hops + 1);
    const up = dirname(at);
    if (up === at) return resolve(path);
    rest.unshift(basename(at));
    at = up;
  }
}

export async function allowedRoots(cwd, outDir = setting("OUT_DIR")) {
  const roots = [await resolveReal(cwd)];
  if (outDir) roots.push(await resolveReal(resolve(cwd, outDir)));
  return roots;
}

// A relative path that climbs out of its start: ".." or "../x", but not a name like "..notes".
export const climbs = (rel) => rel === ".." || rel.startsWith(`..${sep}`);

const inside = (root, path) => {
  const rel = relative(root, path);
  return rel === "" || (!climbs(rel) && !isAbsolute(rel));
};

// GleamCV's own folder, whatever the case: on macOS and Windows a disk finds the folder under any capital letters.
export const isMetaDir = (segment) => segment.toLowerCase() === META_DIR;

async function checked(cwd, path, outDir, verb) {
  const name = String(path ?? "");
  if (!name) throw new PathError("Give a file path.");
  const full = await resolveReal(resolve(cwd, name));
  const roots = await allowedRoots(cwd, outDir);
  const root = roots.find((r) => inside(r, full));
  if (!root) {
    throw new PathError(`"${name}" is outside the resume folder, so it can't be ${verb} here. Use a path inside the folder${roots.length > 1 ? " or the output folder" : ""}; the person can name one more folder with GLEAMCV_OUT_DIR.`);
  }
  if (isMetaDir(relative(root, full).split(sep)[0])) throw new PathError(`"${name}": the .shortlist folder is GleamCV's own.`);
  return full;
}

// The allowed folder that holds `full` (a path already checked), or null.
export async function rootOf(cwd, full, outDir = setting("OUT_DIR")) {
  const resolved = await resolveReal(full);
  return (await allowedRoots(cwd, outDir)).find((r) => inside(r, resolved)) ?? null;
}

// A file the person may read with a tool: inside the same folders.
export const guardRead = (cwd, path, { outDir } = {}) => checked(cwd, path, outDir, "read");

// A file the person names that may be anywhere (an old resume lives in Downloads): only
// a real PDF or a real resume file, judged by where its links lead, and never one under a
// hidden folder such as .ssh or .config. Hidden folders above the resume folder do not count
// (a project may live under ~/.config), but nothing hidden below it, or outside it, is read.
// `kind` is "pdf" (a .pdf file that starts like a PDF) or "resume" (a .json file that starts like
// JSON, or such a PDF). Either must be a plain file under 50 MB.
export const MAX_NAMED_BYTES = 50 * 1024 * 1024;
export async function guardNamed(cwd, path, kind, { outDir } = {}) {
  const name = String(path ?? "");
  if (!name) throw new PathError("Give a file path.");
  const full = await resolveReal(resolve(cwd, name));
  const roots = await allowedRoots(cwd, outDir);
  const root = roots.find((r) => inside(r, full));
  const segments = (root ? relative(root, full) : full).split(sep);
  if (segments.some((part) => part.startsWith(".") && part !== "." && part !== "..")) {
    throw new PathError(`"${name}" is in a hidden folder, which GleamCV does not open. Copy the file to a folder that is not hidden, such as Downloads.`);
  }
  let info;
  try {
    info = await stat(full);
  } catch {
    throw new PathError(`"${name}" was not found.`);
  }
  if (!info.isFile()) throw new PathError(`"${name}" is not a file.`);
  if (info.size > MAX_NAMED_BYTES) throw new PathError(`"${name}" is too big to be a resume.`);
  // Judged by the file the path leads to, not its name: the start of the file must look like what it is
  // called, so a link named cv.pdf or cv.json can't make a tool read some other text (and a parse error
  // never quotes the start of one).
  const handle = await open(full, "r");
  let head;
  try {
    const buffer = Buffer.alloc(16);
    const { bytesRead } = await handle.read(buffer, 0, 16, 0);
    head = buffer.subarray(0, bytesRead).toString("latin1");
  } finally {
    await handle.close();
  }
  const ext = extname(full).toLowerCase();
  const isPdf = ext === ".pdf" && head.startsWith("%PDF-");
  const isJson = ext === ".json" && /^(?:\xEF\xBB\xBF)?\s*\{/.test(head);
  if (kind === "pdf" ? !isPdf : !(isPdf || isJson)) throw new PathError(`"${name}" is not ${kind === "pdf" ? "a PDF" : "a resume file (a .json file or a PDF GleamCV printed)"}.`);
  return full;
}

// A file a tool may write: inside the folders, with the extension the tool
// makes, and never the master resume, another resume, or applications.json.
export async function guardWrite(cwd, path, extension, what, { outDir, overwriteResumes = false } = {}) {
  if (extension && extname(String(path)).toLowerCase() !== extension) {
    throw new PathError(`${what} must be written to a ${extension} file; "${path}" isn't one.`);
  }
  const full = await checked(cwd, path, outDir, "written");
  if (basename(full).toLowerCase() === "applications.json") throw new PathError(`"${path}" is the applications tracker; use track_application for it.`);
  let info = null;
  try {
    info = await lstat(full);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (info?.isDirectory()) throw new PathError(`"${path}" is a folder.`);
  if (info && !overwriteResumes && extname(full).toLowerCase() === ".json") {
    let isResume = false;
    try {
      parseResumeText(await readFile(full, "utf8"));
      isResume = true;
    } catch {
      // Not a resume file: an earlier export may be replaced.
    }
    let isGleamCV = false;
    try {
      const data = JSON.parse(await readFile(full, "utf8"));
      isGleamCV = Boolean(data && typeof data === "object" && !Array.isArray(data) && !data.basics);
    } catch {
      // Not JSON at all.
    }
    // A JSON Resume file (it has `basics`) may be replaced: the caller keeps the old copy first.
    if (isResume && isGleamCV) throw new PathError(`"${path}" is already a resume. An export never replaces a resume; choose another file name.`);
  }
  await mkdir(dirname(full), { recursive: true });
  return full;
}
