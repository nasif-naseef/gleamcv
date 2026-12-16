// Where the local MCP tools may read and write. Paths come from agents, which
// may be reading text other people wrote, so every write lands inside the
// resume folder (symlinks resolved) or the one extra folder the person named
// with GLEAMCV_OUT_DIR. The command line, run by the person, is not guarded.
import { lstat, mkdir, readFile, readlink, realpath } from "node:fs/promises";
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

const inside = (root, path) => {
  const rel = relative(root, path);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
};

async function checked(cwd, path, outDir, verb) {
  const name = String(path ?? "");
  if (!name) throw new PathError("Give a file path.");
  const full = await resolveReal(resolve(cwd, name));
  const roots = await allowedRoots(cwd, outDir);
  const root = roots.find((r) => inside(r, full));
  if (!root) {
    throw new PathError(`"${name}" is outside the resume folder, so it can't be ${verb} here. Use a path inside the folder${roots.length > 1 ? " or the output folder" : ""}; the person can name one more folder with GLEAMCV_OUT_DIR.`);
  }
  if (relative(root, full).split(sep)[0] === META_DIR) throw new PathError(`"${name}": the .shortlist folder is GleamCV's own.`);
  return full;
}

// The allowed folder that holds `full` (a path already checked), or null.
export async function rootOf(cwd, full, outDir = setting("OUT_DIR")) {
  const resolved = await resolveReal(full);
  return (await allowedRoots(cwd, outDir)).find((r) => inside(r, resolved)) ?? null;
}

// A file the person may read with a tool: inside the same folders.
export const guardRead = (cwd, path, { outDir } = {}) => checked(cwd, path, outDir, "read");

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
