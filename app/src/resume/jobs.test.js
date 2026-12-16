import { describe, expect, it } from "vitest";
import {
  applicationsCsv,
  applicationsFile,
  followUpDue,
  mergeJobs,
  normalizeJobs,
  parseApplications,
  sortByFollowUp,
} from "./jobs";

describe("job tracker data", () => {
  it("keeps valid applications and repairs fields", () => {
    expect(
      normalizeJobs([
        { id: "a", company: "Acme", status: "offer", extra: 1, notes: 5 },
        { id: "a", company: "Dup" },
        { company: "No id" },
        { id: "b", status: "ghosted" },
        "x",
      ])
    ).toEqual([
      { id: "a", status: "offer", company: "Acme", role: "", date: "", link: "", notes: "", resume: "", ad: "", followUp: "", interviews: [], contacts: [] },
      { id: "b", status: "wishlist", company: "", role: "", date: "", link: "", notes: "", resume: "", ad: "", followUp: "", interviews: [], contacts: [] },
    ]);
    expect(normalizeJobs("nope")).toEqual([]);
  });

  it("keeps the job ad's text, and reads older files that don't have one", () => {
    expect(normalizeJobs([{ id: "a", ad: "We use Kafka." }])[0].ad).toBe("We use Kafka.");
    expect(normalizeJobs([{ id: "a", company: "Old file" }])[0].ad).toBe("");
  });

  it("round-trips the applications file the plugin writes", () => {
    const jobs = normalizeJobs([{ id: "k3j9x2ab", status: "applied", company: "Acme", resume: "resume.acme.json" }]);
    const { filename, text } = applicationsFile(jobs);
    expect(filename).toBe("applications.json");
    expect(JSON.parse(text)).toMatchObject({ format: "shortlist-applications", version: 1 });
    expect(parseApplications(text)).toEqual(jobs);
    expect(parseApplications(JSON.stringify([{ id: "x", company: "Bare list" }]))[0].company).toBe("Bare list");
  });

  it("explains files it can't read", () => {
    expect(() => parseApplications("{")).toThrow(/isn't valid JSON/);
    expect(() => parseApplications('{"format":"shortlist","resume":{}}')).toThrow(/isn't an applications file/);
    expect(() => parseApplications('{"format":"shortlist-applications","version":1,"applications":[]}')).toThrow(/no applications/);
  });

  it("adds new applications and never overwrites ones already here", () => {
    const current = normalizeJobs([{ id: "a", company: "Edited here" }]);
    const incoming = normalizeJobs([{ id: "a", company: "Old copy" }, { id: "b", company: "New" }]);
    const result = mergeJobs(current, incoming);
    expect(result).toMatchObject({ added: 1, skipped: 1 });
    expect(result.jobs.map((j) => j.company)).toEqual(["New", "Edited here"]);
  });

  it("names the resume that was sent in the spreadsheet, not its internal id", () => {
    const jobs = normalizeJobs([{ id: "a", company: "Acme", resume: "main" }, { id: "b", company: "Beta", resume: "gone" }]);
    const names = { main: "Maya, product" };
    const lines = applicationsCsv(jobs, (id) => names[id]).text.split("\r\n");
    expect(lines[1]).toContain(',"Maya, product",');
    expect(lines[1]).not.toContain("main");
    expect(lines[2]).not.toContain("gone");
  });

  it("writes a spreadsheet copy, quoting cells and defusing formulas", () => {
    const jobs = normalizeJobs([
      { id: "a", status: "interview", company: 'Acme, "Inc"', role: "=HYPERLINK(1)", notes: "line1\nline2", ad: "never exported" },
      { id: "b", company: "-2+3", date: "2026-12-01" },
    ]);
    const { filename, text } = applicationsCsv(jobs);
    expect(filename).toBe("applications.csv");
    const lines = text.split("\r\n");
    expect(lines[0]).toBe("\uFEFFCompany,Role,Status,Date,Link,Resume,Notes,Follow up,Interviews,Contacts");
    expect(lines[1]).toBe('"Acme, ""Inc""",\'=HYPERLINK(1),Interview,,,,"line1\nline2",,,');
    expect(lines[2]).toBe("'-2+3,,Wishlist,2026-12-01,,,,,,");
    expect(text).not.toMatch(/never exported/);
  });

  it("reads an applications file that starts with a byte-order mark", () => {
    const { text } = applicationsFile(normalizeJobs([{ id: "a", company: "Acme" }]));
    expect(parseApplications("\uFEFF" + text)[0].company).toBe("Acme");
  });

  it("keeps interviews, contacts and a follow-up date, and repairs bad ones", () => {
    const [job] = normalizeJobs([
      {
        id: "a",
        followUp: "2026-12-20",
        interviews: [
          { id: "i1", when: "2026-12-18T14:30", kind: "video", notes: "With Sam", extra: 1 },
          { when: "2026-12-19", kind: "dinner" },
          "nope",
          { id: "i1", kind: "phone" },
        ],
        contacts: [{ id: "c1", name: "Sam Lee", role: "Recruiter", contact: "sam@example.com" }, null, { name: 7 }],
      },
    ]);
    expect(job.followUp).toBe("2026-12-20");
    expect(job.interviews).toHaveLength(3);
    expect(job.interviews[0]).toEqual({ id: "i1", when: "2026-12-18T14:30", kind: "video", notes: "With Sam" });
    expect(job.interviews[1]).toMatchObject({ when: "2026-12-19", kind: "other", notes: "" });
    expect(job.interviews[1].id).toMatch(/^[a-z0-9]+$/);
    expect(job.interviews[1].id).not.toBe("i1");
    expect(job.interviews[2]).toMatchObject({ kind: "phone" });
    expect(job.interviews[2].id).not.toBe("i1");
    expect(job.contacts).toHaveLength(2);
    expect(job.contacts[0]).toEqual({ id: "c1", name: "Sam Lee", role: "Recruiter", contact: "sam@example.com" });
    expect(job.contacts[1]).toMatchObject({ name: "", role: "", contact: "" });
    expect(normalizeJobs([{ id: "b", followUp: "soon", interviews: "x", contacts: {} }])[0]).toMatchObject({
      followUp: "",
      interviews: [],
      contacts: [],
    });
  });

  it("marks follow-ups due on or before today, but not closed applications", () => {
    const today = "2026-12-15";
    expect(followUpDue({ status: "applied", followUp: "2026-12-15" }, today)).toBe(true);
    expect(followUpDue({ status: "interview", followUp: "2026-12-01" }, today)).toBe(true);
    expect(followUpDue({ status: "applied", followUp: "2026-12-16" }, today)).toBe(false);
    expect(followUpDue({ status: "applied", followUp: "" }, today)).toBe(false);
    expect(followUpDue({ status: "rejected", followUp: "2026-12-01" }, today)).toBe(false);
    expect(followUpDue({ status: "offer", followUp: "2026-12-01" }, today)).toBe(false);
  });

  it("sorts by follow-up date, soonest first, with undated ones last in their order", () => {
    const jobs = normalizeJobs([
      { id: "a" },
      { id: "b", followUp: "2026-12-20" },
      { id: "c" },
      { id: "d", followUp: "2026-12-10" },
    ]);
    expect(sortByFollowUp(jobs).map((j) => j.id)).toEqual(["d", "b", "a", "c"]);
  });

  it("puts follow-ups, interviews and contacts in the spreadsheet, defusing formulas", () => {
    const jobs = normalizeJobs([
      {
        id: "a",
        company: "Acme",
        followUp: "2026-12-20",
        interviews: [
          { when: "2026-12-18T14:30", kind: "video", notes: "=cmd" },
          { when: "2026-12-22T09:00", kind: "onsite" },
        ],
        contacts: [{ name: "=Sam", role: "Recruiter", contact: "sam@example.com" }, { name: "Ana" }],
      },
    ]);
    const row = applicationsCsv(jobs).text.split("\r\n")[1];
    expect(row).toBe(
      "Acme,,Wishlist,,,,,2026-12-20,2026-12-18 14:30 Video: =cmd; 2026-12-22 09:00 Onsite,'=Sam (Recruiter) sam@example.com; Ana"
    );
  });

  it("round-trips interviews and contacts through the file", () => {
    const jobs = normalizeJobs([{ id: "a", followUp: "2026-12-20", interviews: [{ id: "i", when: "2026-12-18T10:00", kind: "phone" }], contacts: [{ id: "c", name: "Sam" }] }]);
    expect(parseApplications(applicationsFile(jobs).text)).toEqual(jobs);
  });
});
