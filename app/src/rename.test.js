import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { BACKUP_FORMAT, HANDOFF_KEY, INDEX_KEY, backupFile, parseBackup, reviewKey } from "./resume/library";
import { STORAGE_KEY, emptyResume } from "./resume/model";
import { JOBS_KEY } from "./resume/jobs";
import { APPLICATIONS_FORMAT } from "./resume/applications";
import { SOURCE_NAME } from "./resume/pdfSource";
import { toJsonResume, fromJsonResume } from "./resume/jsonresume";
import { THEME_KEY } from "./ui/theme";
import { LANDING_PATH } from "./site";

// The product was called Shortlist until 0.2.0. Its name lives on only where a
// saved file, a saved setting or a real address needs it, and this test is the
// whole list. A new use of the old name anywhere else fails here.

const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim() + "/";
const HISTORY = [/^designs\//, /^docs\/plans\//, /^CHANGELOG\.md$/, /(^|\/)package-lock\.json$/, /^app\/src\/rename\.test\.js$/, /^engine\/test\/rename\.test\.js$/];

// Each entry: what may stay, and why. `files` narrows an entry to the files it
// belongs to (any file when absent).
const ALLOWED = [
  // Saved work: formats and names that older copies read and write.
  { re: /"?format"?\s*[:=]\s*\\?"shortlist\\?"/g, why: "the backup file's id" },
  { re: /BACKUP_FORMAT = "shortlist"/g, why: "the backup file's id" },
  { re: /toBe\("shortlist"\)|"shortlist", "custom-resume-generator"/g, why: "the backup file's id, checked or accepted" },
  { re: /\bshortlist-(?:applications|workspace)\b/g, why: "the applications file's and the workspace file's ids" },
  { re: /\bshortlist-resume\.json\b/g, why: "the backup file inside a printed PDF" },
  { re: /\bmeta\.shortlist\b|\{ shortlist: extras \}/g, why: "the JSON Resume block" },
  { re: /\.shortlist\b/g, why: "the history folder in a resume folder" },
  { re: /\bshortlist:(?:theme|moved-tidied|moved-in|moved|review|live-probe|live|handoff|check|backup|persist|probe|import|\*|(?="))/g, why: "storage keys" },
  { re: /\b__SHORTLIST_IMPORT__\b/g, why: "the command line's hand-off to the app" },
  { re: /"?shortlist-files"?|"shortlist-meta"|"shortlist-"|shortlist-\*/g, why: "the IndexedDB and cache names", files: /^(app\/src\/(offline|ui\/safety|resume\/library)|scripts\/try-forward\.mjs$)/ },
  { re: /(?<!shortlist)@shortlist\b/g, why: "calendar event ids" },
  { re: /const KEY = "shortlist"|shortlist: \{ view|under "shortlist"/g, why: "the history entry the editor keeps" },
  // Old settings and the old command, still read.
  { re: /SHORTLIST_(?:DIR|OUT_DIR|CHROME)\b|SHORTLIST_\*|SHORTLIST_\$\{name\}/g, why: "old settings, still read" },
  { re: /"shortlist-resume": "\.\/cli\.js"|`shortlist-resume`/g, why: "the old command, a second name of the package" },
  // Real addresses that are not ours to rename yet.
  { re: /nasif-naseef(?:\.github\.io)?\/shortlist-resume/g, why: "the repository and its Pages address" },
  { re: /shortlist-resume-mcp(?:\.shortlist-resume\.workers\.dev)?|shortlist-resume\.workers\.dev/g, why: "the Worker and its address" },
  { re: /shortlist-resume-v\d/g, why: "old release tags" },
  // The folder the old Pages address serves from, and the old npm package, named where they are forwarded or marked as moved.
  { re: /\bshortlist-resume\b/g, why: "the old address's folder and the old package", files: /^(\.github\/workflows\/|scripts\/(old-pages-site\.js|try-forward\.mjs)$|docs\/(old-pages-address\/README|release-0\.2\.0)\.md$)/ },
  { re: /\/shortlist-resume\//g, why: "the folder the old Pages address serves from (site.js: LANDING_PATH)" },
  // Words that explain the rename.
  { re: /\bShortlist(?: is now GleamCV|, a free resume builder, is now called| before 0\.2\.0)/g, why: "the old address's notice", files: /^(app\/(forward|welcome)\/|hosted\/scripts\/smoke\.mjs$|\.github\/workflows\/(deploy|health)\.yml$)/ },
  { re: /\bShortlist\b/g, why: "the rename, explained", files: /^(app\/src\/resume\/library\.js|README\.md|\.github\/workflows\/release\.yml|scripts\/old-pages-site\.js|docs\/(old-pages-address\/README|release-0\.2\.0)\.md)$/ },
  { re: /\bshortlist(?:ed|ing)\b/gi, why: "the ordinary word" },
];

const tracked = () => execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 }).split("\0").filter(Boolean);

function leftovers() {
  const found = [];
  for (const file of tracked()) {
    if (HISTORY.some((re) => re.test(file))) continue;
    let text;
    try {
      const bytes = readFileSync(root + file);
      if (bytes.includes(0)) continue;
      text = bytes.toString("utf8");
    } catch {
      continue;
    }
    if (/shortlist/i.test(file)) found.push(`${file} (its name)`);
    text.split("\n").forEach((line, i) => {
      let rest = line;
      for (const { re, files } of ALLOWED) if (!files || files.test(file)) rest = rest.replace(re, " ");
      if (/shortlist/i.test(rest)) found.push(`${file}:${i + 1}: ${line.trim().slice(0, 120)}`);
    });
  }
  return found;
}

describe("the old name", () => {
  it("is used only where saved work, old settings or a real address need it", () => {
    expect(leftovers()).toEqual([]);
  });
});

describe("what older copies and saved files rely on", () => {
  it("keeps the storage keys, the backup id and the file names", () => {
    expect([STORAGE_KEY, INDEX_KEY, JOBS_KEY]).toEqual(["resume:v2", "resumes:index", "jobs:v1"]);
    expect([THEME_KEY, HANDOFF_KEY, reviewKey("b2")]).toEqual(["shortlist:theme", "shortlist:handoff", "shortlist:review:b2"]);
    expect(BACKUP_FORMAT).toBe("shortlist");
    expect(APPLICATIONS_FORMAT).toBe("shortlist-applications");
    expect(SOURCE_NAME).toBe("shortlist-resume.json");
    expect(LANDING_PATH).toBe("/shortlist-resume/");
  });

  it("writes backups an older copy opens, and reads the ones older copies wrote", () => {
    const { text } = backupFile("main", "Ada", window.localStorage, { ...emptyResume(), info: { ...emptyResume().info, name: "Ada Lovelace" } });
    expect(JSON.parse(text)).toMatchObject({ format: "shortlist", version: 1, name: "Ada" });
    for (const file of [
      { format: "shortlist", version: 1, name: "From 0.1.0", resume: { info: { name: "Sam Lee" } } },
      { format: "custom-resume-generator", version: 1, name: "Before that", resume: { info: { name: "Sam Lee" } } },
    ]) expect(parseBackup(JSON.stringify(file)).resume.info.name).toBe("Sam Lee");
  });

  it("keeps the JSON Resume block under its old name, both ways", () => {
    const resume = { ...emptyResume(), info: { ...emptyResume().info, name: "Ada Lovelace" } };
    const out = toJsonResume(resume);
    expect(Object.keys(out.meta)).toContain("shortlist");
    expect(fromJsonResume(JSON.parse(JSON.stringify(out))).resume.info.name).toBe("Ada Lovelace");
  });
});
