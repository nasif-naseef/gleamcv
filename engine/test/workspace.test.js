import { beforeEach, describe, expect, it } from "vitest";
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  listApplications,
  listVersions,
  patchResume,
  restoreVersion,
  saveResume,
  tailorResume,
  trackApplication,
  workspaceStatus,
  WorkspaceError,
} from "../lib/workspace.js";
import { parseApplications } from "../dist/model.js";

const fixtures = new URL("./fixtures/", import.meta.url).pathname;
const seed = () => JSON.parse(readFileSync(join(fixtures, "seed.json"), "utf8"));
const read = (dir, file) => JSON.parse(readFileSync(join(dir, file), "utf8"));
const NOW = new Date("2026-12-15T10:00:00Z");
let dir;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "gleamcv-ws-"));
});

describe("overlapping changes", () => {
  it("keeps every version when calls run at the same time", async () => {
    await saveResume(dir, "resume.json", seed(), { now: NOW });
    await Promise.all(Array.from({ length: 12 }, (_, i) => patchResume(dir, "resume.json", [{ op: "set", path: "info.name", value: `Name ${i}` }], { now: NOW })));
    expect(await listVersions(dir, "resume.json")).toHaveLength(12);
    expect(readdirSync(join(dir, ".shortlist", "history", "resume.json"))).toHaveLength(12);
  });
});

describe("saving resumes", () => {
  it("writes a GleamCV backup file and reports what the app dropped", async () => {
    const result = await saveResume(dir, "resume.json", { ...seed(), hobbies: ["chess"] }, { now: NOW });
    expect(result).toMatchObject({ file: "resume.json", person: "Jane Doe", version: null });
    expect(result.changes).toContainEqual({ path: "hobbies", kind: "dropped", from: ["chess"] });
    expect(read(dir, "resume.json")).toMatchObject({ format: "shortlist", version: 1, resume: { info: { name: "Jane Doe" } } });
  });

  it("keeps the earlier version before overwriting, and can restore it", async () => {
    await saveResume(dir, "resume.json", seed(), { now: NOW });
    const changed = seed();
    changed.info.name = "Jane Q. Doe";
    const second = await saveResume(dir, "resume.json", changed, { now: new Date("2026-12-15T11:00:00Z"), note: "middle initial" });
    expect(second.version).toBe("2026-12-15T11-00-00-000Z");
    const versions = await listVersions(dir, "resume.json");
    expect(versions).toEqual([{ version: "2026-12-15T11-00-00-000Z", person: "Jane Doe", note: "middle initial" }]);
    await restoreVersion(dir, "resume.json", versions[0].version, { now: new Date("2026-12-15T12:00:00Z") });
    expect(read(dir, "resume.json").resume.info.name).toBe("Jane Doe");
    expect(await listVersions(dir, "resume.json")).toHaveLength(2);
  });

  it("refuses paths outside the workspace and files that aren't resumes", async () => {
    await expect(saveResume(dir, "../escape.json", seed())).rejects.toThrow(WorkspaceError);
    await expect(saveResume(dir, "/tmp/abs.json", seed())).rejects.toThrow(/inside the workspace/);
    await expect(saveResume(dir, "notes.md", seed())).rejects.toThrow(/\.json/);
    await expect(saveResume(dir, "applications.json", seed())).rejects.toThrow(/applications/);
    await expect(saveResume(dir, ".shortlist/x.json", seed())).rejects.toThrow(/\.shortlist/);
    await expect(saveResume(dir, "empty.json", { info: {} })).rejects.toThrow(/no resume content/);
  });

  it("treats the history folder under other capitals as the same folder (a disk that ignores case), and accepts a name that starts with two dots", async () => {
    const odd = ".shortlist".replace("s", "S");
    for (const bad of [`${odd}/x.json`, `${odd.toUpperCase()}/history/resume.json/x.json`]) await expect(saveResume(dir, bad, seed())).rejects.toThrow(/\.shortlist/);
    await expect(saveResume(dir, "..notes.json", seed(), { now: NOW })).resolves.toMatchObject({ file: "..notes.json" });
  });
});

describe("patching", () => {
  beforeEach(() => saveResume(dir, "resume.json", seed(), { now: NOW }));

  it("sets, inserts and removes by path, then saves with a version kept", async () => {
    const result = await patchResume(
      dir,
      "resume.json",
      [
        { op: "set", path: "info.name", value: "J. Doe" },
        { op: "insert", path: "skills", index: 0, value: "Rust" },
        { op: "set", path: "theme.template", value: "classic" },
      ],
      { now: new Date("2026-12-15T11:00:00Z") }
    );
    expect(result.version).toBeTruthy();
    const { resume } = read(dir, "resume.json");
    expect(resume.info.name).toBe("J. Doe");
    expect(resume.skills[0]).toBe("Rust");
    expect(resume.theme.template).toBe("classic");
    const removed = await patchResume(dir, "resume.json", [{ op: "remove", path: "skills[0]" }], { now: new Date("2026-12-15T12:00:00Z") });
    expect(read(dir, "resume.json").resume.skills[0]).not.toBe("Rust");
    expect(removed.changes).toEqual([]);
  });

  it("reports values the app wouldn't keep, and refuses bad paths without writing", async () => {
    const result = await patchResume(dir, "resume.json", [{ op: "set", path: "theme.template", value: "neon" }], { now: NOW });
    expect(result.changes).toContainEqual({ path: "theme.template", kind: "changed", from: "neon", to: "auto" });
    const before = readFileSync(join(dir, "resume.json"), "utf8");
    await expect(patchResume(dir, "resume.json", [{ op: "remove", path: "skills[99]" }])).rejects.toThrow(/skills\[99\]/);
    await expect(patchResume(dir, "resume.json", [{ op: "set", path: "__proto__.x", value: 1 }])).rejects.toThrow(WorkspaceError);
    expect(readFileSync(join(dir, "resume.json"), "utf8")).toBe(before);
  });
});

describe("tailored copies", () => {
  beforeEach(() => saveResume(dir, "resume.json", seed(), { now: NOW }));

  it("copies the master for a job and remembers where it came from", async () => {
    const copy = await tailorResume(dir, { from: "resume.json", company: "Acme Corp", role: "Senior PM", link: "https://jobs.example.com/1" }, { now: NOW });
    expect(copy.file).toBe("resume.acme-corp-senior-pm.json");
    expect(read(dir, copy.file).resume.info.name).toBe("Jane Doe");
    await expect(tailorResume(dir, { from: "resume.json", company: "Acme Corp", role: "Senior PM" })).rejects.toThrow(/already exists/);
    const status = await workspaceStatus(dir, { now: NOW });
    expect(status.resumes.find((r) => r.file === copy.file)).toMatchObject({
      basedOn: "resume.json",
      job: { company: "Acme Corp", role: "Senior PM", link: "https://jobs.example.com/1" },
    });
    expect(status.resumes.find((r) => r.file === "resume.json")).toMatchObject({ basedOn: null, copies: [copy.file] });
  });
});

describe("tailored copies for companies in any script", () => {
  beforeEach(() => saveResume(dir, "resume.json", seed(), { now: NOW }));
  it("names the file from letters of any script and keeps different roles apart", async () => {
    const names = {};
    for (const [company, role] of [["トヨタ自動車", ""], ["Яндекс", ""], ["شركة النور", ""], ["חברת אור", ""], ["شرکت روشنگر", ""], ["Яндекс Go", "Backend"], ["Ørsted", "Ingeniør"], ["Größenwahn Bau", ""], ["NTT データ", ""], ["NTT コミュニケーションズ", ""], ["Acme", "工程师"], ["Acme", "设计师"]]) {
      names[company + role] = (await tailorResume(dir, { from: "resume.json", company, role }, { now: NOW })).file;
    }
    expect(names["Яндекс Go" + "Backend"]).toBe("resume.яндекс-go-backend.json");
    expect(names["Ørsted" + "Ingeniør"]).toBe("resume.orsted-ingenior.json");
    expect(names["Größenwahn Bau"]).toBe("resume.grossenwahn-bau.json");
    expect(new Set(Object.values(names)).size).toBe(12);
    await expect(tailorResume(dir, { from: "resume.json", company: "Acme", role: "工程师" })).rejects.toThrow(/already exists/);
  });
  it("asks for a file name when the company has no letters", async () => {
    await expect(tailorResume(dir, { from: "resume.json", company: "!!!" })).rejects.toThrow(/file option/);
    expect((await tailorResume(dir, { from: "resume.json", company: "!!!", file: "resume.x.json" })).file).toBe("resume.x.json");
    await expect(tailorResume(dir, { from: "resume.json", company: "  " })).rejects.toThrow(/Give the company/);
  });
});

describe("applications", () => {
  it("adds, updates without duplicates, and lists by status", async () => {
    const added = await trackApplication(dir, { company: "Acme Corp", role: "Senior PM", status: "applied", resume: "resume.acme.json" }, { now: NOW });
    expect(added).toMatchObject({ action: "added", application: { company: "Acme Corp", status: "applied", date: "2026-12-15" } });
    const updated = await trackApplication(
      dir,
      { company: "acme corp", role: "senior pm", status: "interview", notes: "Call with Sam" },
      { now: new Date("2026-12-20T10:00:00Z") }
    );
    expect(updated.action).toBe("updated");
    expect(updated.application).toMatchObject({ id: added.application.id, status: "interview", date: "2026-12-20", resume: "resume.acme.json" });
    expect(updated.application.notes).toBe("2026-12-20: Call with Sam");
    const file = read(dir, "applications.json");
    expect(file).toMatchObject({ format: "shortlist-applications", version: 1 });
    expect(file.applications).toHaveLength(1);
    expect(await listApplications(dir, { status: "interview" })).toHaveLength(1);
    expect(await listApplications(dir, { status: "offer" })).toHaveLength(0);
    await expect(trackApplication(dir, { company: "X", role: "Y", status: "ghosted" })).rejects.toThrow(/status/);
  });

  it("flags applications that could use a follow-up, and resumes that don't exist", async () => {
    await trackApplication(dir, { company: "Old Co", role: "Dev", status: "applied", resume: "resume.gone.json" }, { now: new Date("2026-12-01T10:00:00Z") });
    const status = await workspaceStatus(dir, { now: NOW });
    expect(status.applications.byStatus.applied).toBe(1);
    expect(status.followUps).toEqual([expect.objectContaining({ company: "Old Co", days: 14 })]);
    expect(status.missingResumes).toEqual(["resume.gone.json"]);
  });

  it("records interviews, contacts and a follow-up date, in the editor's format", async () => {
    const { application } = await trackApplication(
      dir,
      {
        company: "Acme",
        role: "PM",
        status: "interview",
        followUp: "2026-12-14",
        interview: { when: "2026-12-18T14:30", kind: "video", notes: "With Sam" },
        contact: { name: "Sam Lee", role: "Recruiter", contact: "sam@example.com" },
      },
      { now: NOW }
    );
    expect(application.followUp).toBe("2026-12-14");
    expect(application.interviews).toEqual([expect.objectContaining({ when: "2026-12-18T14:30", kind: "video", notes: "With Sam" })]);
    expect(application.contacts).toEqual([expect.objectContaining({ name: "Sam Lee", role: "Recruiter", contact: "sam@example.com" })]);
    // A second call adds to the lists and never replaces them.
    const again = await trackApplication(dir, { id: application.id, interview: { when: "2026-12-22T09:00", kind: "onsite" } }, { now: NOW });
    expect(again.application.interviews.map((i) => i.kind)).toEqual(["video", "onsite"]);
    expect(again.application.contacts).toHaveLength(1);
    await expect(trackApplication(dir, { id: application.id, followUp: "next week" })).rejects.toThrow(/YYYY-MM-DD/);
    await expect(trackApplication(dir, { id: application.id, interview: { kind: "dinner" } })).rejects.toThrow(/kind/);

    await trackApplication(dir, { company: "Later", role: "Dev", status: "applied", followUp: "2026-12-30" }, { now: NOW });
    expect((await listApplications(dir, { due: true, now: NOW })).map((j) => j.company)).toEqual(["Acme"]);
    const status = await workspaceStatus(dir, { now: NOW });
    expect(status.followUps).toEqual([expect.objectContaining({ company: "Acme", followUp: "2026-12-14", due: true })]);

    // The file is the same as the editor's own.
    const file = read(dir, "applications.json");
    expect(file).toMatchObject({ format: "shortlist-applications", version: 1 });
    expect(parseApplications(JSON.stringify(file))).toEqual(file.applications);
  });

  it("loads an applications file written before interviews and contacts", async () => {
    writeFileSync(
      join(dir, "applications.json"),
      JSON.stringify({ format: "shortlist-applications", version: 1, applications: [{ id: "old00001", status: "applied", company: "Old", unknown: 1 }] })
    );
    const [job] = await listApplications(dir);
    expect(job).toMatchObject({ company: "Old", followUp: "", interviews: [], contacts: [] });
    expect(job.unknown).toBeUndefined();
  });

  it("leaves a hand-written applications file it can't read alone", async () => {
    writeFileSync(join(dir, "applications.json"), "{ not json");
    await expect(trackApplication(dir, { company: "A", role: "B" })).rejects.toThrow(/applications.json/);
    expect(readFileSync(join(dir, "applications.json"), "utf8")).toBe("{ not json");
    expect(existsSync(join(dir, ".shortlist"))).toBe(false);
  });
});

describe("opening a changed resume for review", () => {
  it("finds the version an agent's last save replaced", async () => {
    const { previousVersion } = await import("../lib/open.js");
    const path = join(dir, "resume.json");
    await saveResume(dir, "resume.json", seed(), { now: NOW });
    expect(await previousVersion(path)).toBeNull();
    const edited = seed();
    (edited.resume ?? edited).info.name = "Jane Q. Doe";
    await patchResume(dir, "resume.json", [{ op: "set", path: "info.name", value: "Jane Q. Doe" }], { now: new Date("2026-12-15T11:00:00Z") });
    const before = await previousVersion(path);
    expect(JSON.parse(before).resume.info.name).toBe("Jane Doe");
    expect(await previousVersion(join(dir, "missing.json"))).toBeNull();
  });
});
