#!/usr/bin/env node
// Builds build/shortlist-resume-skill.zip: the Shortlist skill for web chats
// (claude.ai's skill upload), from web/skills/shortlist-resume/ plus the file
// format guide and the example resumes, generated from the engine so they can't
// drift. Run after `npm run build:engine` (the root script build:web-skill does both).
//   node scripts/build-web-skill.js            build the zip, then check it
//   node scripts/build-web-skill.js --check    check an existing zip (default path, or the next argument)
// The rules checked are claude.ai's upload rules; sources are in web/README.md.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { inflateRawSync, deflateRawSync } from "node:zlib";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const SKILL = "shortlist-resume";
const source = join(root, "web", "skills", SKILL);
const OUT = join(root, "build", `${SKILL}-skill.zip`);
// claude.ai states no zip size limit; this keeps ours far below any plausible one.
const MAX_BYTES = 1024 * 1024;
const REQUIRED = ["SKILL.md", "scripts/share_link.py", "references/format.md", "references/examples/professional.json"];

// ---- Frontmatter rules (name: 64 chars, lowercase letters, digits, hyphens, no
// reserved words; description: what and when, 200 chars on claude.ai; no XML tags).
export function checkSkillText(text, folder) {
  const problems = [];
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!match) return ["SKILL.md must start with YAML frontmatter between --- lines."];
  const fields = {};
  for (const line of match[1].split("\n")) {
    const kv = /^([a-z-]+):\s*(.*)$/.exec(line);
    if (kv) fields[kv[1]] = kv[2].trim();
    else if (line.trim()) problems.push(`Frontmatter line not understood (keep each field on one line): ${line}`);
  }
  const { name = "", description = "" } = fields;
  if (!name) problems.push("Frontmatter has no name.");
  if (name.length > 64) problems.push(`name is ${name.length} characters; the limit is 64.`);
  if (name && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) problems.push("name may use only lowercase letters, digits and single hyphens.");
  if (/anthropic|claude/i.test(name)) problems.push('name may not contain "anthropic" or "claude".');
  if (folder !== undefined && name !== folder) problems.push(`The folder is "${folder}" but name is "${name}"; they must match.`);
  if (!description) problems.push("Frontmatter has no description.");
  if (description.length > 200) problems.push(`description is ${description.length} characters; claude.ai allows 200.`);
  if (/[<>]/.test(name + description)) problems.push("name and description may not contain < or > (XML tags).");
  if (/[^\x20-\x7e]/.test(name + description)) problems.push("Keep name and description to plain ASCII (uploads fail on some characters).");
  if (/^["']/.test(description)) problems.push("Write the description unquoted.");
  for (const key of Object.keys(fields)) {
    if (!["name", "description", "license", "dependencies", "compatibility", "metadata", "allowed-tools"].includes(key))
      problems.push(`Unknown frontmatter field: ${key}.`);
  }
  return problems;
}

// ---- A small zip writer and reader (deflate, CRC-32), so no dependency is needed.
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// entries: [{ path, data? }] in order; a path ending in "/" is a folder.
// Times are fixed (1980-01-01) so the same input gives the same bytes.
export function zip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const { path, data = Buffer.alloc(0) } of entries) {
    const name = Buffer.from(path, "utf8");
    const folder = path.endsWith("/");
    const packed = folder ? data : deflateRawSync(data, { level: 9 });
    const method = folder ? 0 : 8;
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0x21, 12); // 1980-01-01
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(0x031e, 4); // made by: Unix, zip 3.0
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x21, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE((((folder ? 0o40755 : 0o100644) << 16) | (folder ? 0x10 : 0)) >>> 0, 38);
    central.writeUInt32LE(offset, 42);
    locals.push(local, name, packed);
    centrals.push(central, name);
    offset += local.length + name.length + packed.length;
  }
  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

export function unzip(buffer) {
  const endAt = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (endAt < 0) throw new Error("Not a zip file (no end of central directory).");
  const count = buffer.readUInt16LE(endAt + 10);
  let at = buffer.readUInt32LE(endAt + 16);
  const files = new Map();
  for (let i = 0; i < count; i++) {
    if (buffer.readUInt32LE(at) !== 0x02014b50) throw new Error("Damaged zip central directory.");
    const method = buffer.readUInt16LE(at + 10);
    const crc = buffer.readUInt32LE(at + 16);
    const size = buffer.readUInt32LE(at + 20);
    const nameLength = buffer.readUInt16LE(at + 28);
    const extra = buffer.readUInt16LE(at + 30) + buffer.readUInt16LE(at + 32);
    const local = buffer.readUInt32LE(at + 42);
    const path = buffer.toString("utf8", at + 46, at + 46 + nameLength);
    const dataAt = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    const raw = buffer.subarray(dataAt, dataAt + size);
    const data = method === 8 ? inflateRawSync(raw) : method === 0 ? raw : null;
    if (!data) throw new Error(`${path}: unsupported compression method ${method}.`);
    if (crc32(data) !== crc) throw new Error(`${path}: CRC mismatch.`);
    files.set(path, data);
    at += 46 + nameLength + extra;
  }
  return files;
}

// ---- The zip's layout: one folder at the root, named after the skill.
export function checkZip(buffer) {
  const problems = [];
  if (buffer.length > MAX_BYTES) problems.push(`The zip is ${buffer.length} bytes; keep it under ${MAX_BYTES}.`);
  let files;
  try {
    files = unzip(buffer);
  } catch (error) {
    return [...problems, error.message];
  }
  const paths = [...files.keys()];
  const tops = new Set(paths.map((p) => p.split("/")[0]));
  if (tops.size !== 1 || paths.some((p) => !p.includes("/")))
    problems.push(`The zip must hold exactly one folder at its root, with every file inside it (found: ${[...tops].join(", ")}).`);
  const folder = [...tops][0];
  for (const p of paths) {
    if (p.startsWith("/") || p.split("/").includes("..") || p.includes("\\")) problems.push(`Unsafe path in zip: ${p}`);
    if (/(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db)(\/|$)/.test(p)) problems.push(`Junk file in zip: ${p}`);
  }
  for (const want of REQUIRED) if (!files.has(`${folder}/${want}`)) problems.push(`Missing ${folder}/${want}.`);
  const skill = files.get(`${folder}/SKILL.md`);
  if (skill) problems.push(...checkSkillText(skill.toString("utf8"), folder));
  return problems;
}

function walk(dir) {
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const path = join(dir, name);
      if (name === "__pycache__" || name.startsWith(".")) return [];
      return statSync(path).isDirectory() ? walk(path) : [path];
    });
}

async function build() {
  const formatModule = join(root, "engine", "lib", "format.js");
  if (!existsSync(join(root, "engine", "dist", "model.js"))) {
    console.error("No engine build found. Run `npm run build:engine` first (or `npm run build:web-skill`, which does both).");
    process.exit(1);
  }
  const problems = checkSkillText(readFileSync(join(source, "SKILL.md"), "utf8"), SKILL);
  if (problems.length) fail(problems);

  const { formatGuide } = await import(pathToFileURL(formatModule).href);
  const files = new Map(walk(source).map((path) => [relative(source, path).split("\\").join("/"), readFileSync(path)]));
  files.set("references/format.md", Buffer.from(formatGuide(), "utf8"));
  const examples = join(root, "engine", "examples");
  for (const name of readdirSync(examples).filter((n) => n.endsWith(".json")).sort())
    files.set(`references/examples/${name}`, readFileSync(join(examples, name)));

  const entries = [];
  const folders = new Set();
  for (const path of [...files.keys()].sort((a, b) => (a === "SKILL.md" ? -1 : b === "SKILL.md" ? 1 : a.localeCompare(b)))) {
    const parts = `${SKILL}/${path}`.split("/");
    for (let i = 1; i < parts.length; i++) {
      const folder = parts.slice(0, i).join("/") + "/";
      if (!folders.has(folder)) (folders.add(folder), entries.push({ path: folder }));
    }
    entries.push({ path: `${SKILL}/${path}`, data: files.get(path) });
  }
  const buffer = zip(entries);
  mkdirSync(join(root, "build"), { recursive: true });
  writeFileSync(OUT, buffer);
  const after = checkZip(readFileSync(OUT));
  if (after.length) fail(after);
  console.log(`Wrote ${relative(root, OUT)} (${files.size} files, ${buffer.length} bytes). Upload it in claude.ai: see web/README.md.`);
}

function fail(problems) {
  for (const p of problems) console.error(`web skill: ${p}`);
  process.exit(1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes("--check")) {
    const path = process.argv.slice(2).find((a) => a !== "--check") ?? OUT;
    if (!existsSync(path)) fail([`No zip at ${path}. Run npm run build:web-skill first.`]);
    const problems = checkZip(readFileSync(path));
    if (problems.length) fail(problems);
    console.log(`${relative(root, path) || path}: layout and frontmatter OK for claude.ai upload.`);
  } else {
    await build();
  }
}
