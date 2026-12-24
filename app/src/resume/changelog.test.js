import { describe, expect, it } from "vitest";
import { emptyResume, normalizeResume } from "./model";
import { LIMIT, MERGE_MS, aiToastText, emptyLog, findStep, ownSteps, record, stepLabel, undoStep } from "./changelog";

function base() {
  const r = emptyResume();
  r.info.name = "Ada Byron";
  r.experience = [
    { postname: "Engineer", company: "Ledgerline", from: "2021", to: "", expdesc: "Built the ledger\nCut costs 20%" },
    { postname: "Intern", company: "Acme", from: "2019", to: "2020", expdesc: "Wrote tests" },
  ];
  r.skills = ["Go", "SQL"];
  return normalizeResume(r);
}
const edit = (resume, fn) => {
  const r = structuredClone(resume);
  fn(r);
  return normalizeResume(r);
};
const person = { who: "person" };
const ai = { who: "ai" };

describe("record", () => {
  it("adds a step with who, when, both sides and the path-level changes", () => {
    const a = base();
    const b = edit(a, (r) => (r.info.name = "Ada Lovelace"));
    const log = record(emptyLog(), a, b, ai, 1000);
    expect(log.steps).toHaveLength(1);
    const [step] = log.steps;
    expect(step).toMatchObject({ id: 1, who: "ai", at: 1000 });
    expect(step.before).toBe(a);
    expect(step.after).toBe(b);
    expect(step.changes.map((c) => c.text)).toEqual(["About you › name changed"]);
  });

  it("records nothing when nothing changed", () => {
    const log = emptyLog();
    expect(record(log, base(), base(), person)).toBe(log);
  });

  it("joins a person's typing in one place into one step", () => {
    const a = base();
    const b = edit(a, (r) => (r.info.name = "Ada L"));
    const c = edit(b, (r) => (r.info.name = "Ada Lovelace"));
    let log = record(emptyLog(), a, b, person, 1000);
    log = record(log, b, c, person, 1000 + MERGE_MS - 1);
    expect(log.steps).toHaveLength(1);
    expect(log.steps[0].before).toBe(a);
    expect(log.steps[0].after).toBe(c);
    expect(log.steps[0].changes[0]).toMatchObject({ before: "Ada Byron", after: "Ada Lovelace" });
  });

  it("starts a new step after a pause, in another place, or for an AI", () => {
    const a = base();
    const b = edit(a, (r) => (r.info.name = "Ada L"));
    const c = edit(b, (r) => (r.info.name = "Ada Lovelace"));
    const d = edit(c, (r) => (r.skills = ["Go", "SQL", "Rust"]));
    const e = edit(d, (r) => (r.skills = ["Go", "SQL", "Rust", "C"]));
    let log = record(emptyLog(), a, b, person, 0);
    log = record(log, b, c, person, MERGE_MS + 1);
    log = record(log, c, d, person, MERGE_MS + 2);
    log = record(log, d, e, ai, MERGE_MS + 3);
    expect(log.steps.map((s) => s.who)).toEqual(["person", "person", "person", "ai"]);
    expect(log.steps.map((s) => s.id)).toEqual([1, 2, 3, 4]);
  });

  it("drops the step when the person types it back to how it was", () => {
    const a = base();
    const b = edit(a, (r) => (r.info.name = "Ada"));
    let log = record(emptyLog(), a, b, person, 0);
    log = record(log, b, a, person, 10);
    expect(log.steps).toEqual([]);
  });

  it("keeps the newest steps only", () => {
    let log = emptyLog();
    let r = base();
    for (let i = 0; i < LIMIT + 5; i++) {
      const next = edit(r, (x) => (x.info.name = `Name ${i}`));
      log = record(log, r, next, ai, i);
      r = next;
    }
    expect(log.steps).toHaveLength(LIMIT);
    expect(log.steps[0].id).toBe(6);
    expect(findStep(log, 1)).toBeNull();
    expect(findStep(log, 6)).toBe(log.steps[0]);
  });
});

describe("ownSteps", () => {
  it("lists the person's standing changes, newest first, and not an AI's or an undo", () => {
    const a = base();
    const b = edit(a, (r) => (r.info.name = "Ada Lovelace"));
    const c = edit(b, (r) => (r.skills = ["Go"]));
    const d = edit(c, (r) => (r.info.subtitle = "Engineer"));
    let log = record(emptyLog(), a, b, person, 0);
    log = record(log, b, c, ai, 1);
    log = record(log, c, d, person, 2);
    expect(ownSteps(log).map((s) => s.id)).toEqual([3, 1]);
  });

  it("leaves out a change that was undone, and lists it again when the undo is undone", () => {
    const a = base();
    const b = edit(a, (r) => (r.info.name = "Ada Lovelace"));
    let log = record(emptyLog(), a, b, person, 0);
    log = record(log, b, a, { who: "person", undo: true, undoes: 1 }, 1);
    expect(ownSteps(log)).toEqual([]);
    log = record(log, a, b, { who: "person", undo: true, undoes: 2 }, 2);
    expect(ownSteps(log).map((s) => s.id)).toEqual([1]);
  });
});

describe("undoStep", () => {
  const stepOf = (before, after, meta = ai) => record(emptyLog(), before, after, meta, 0).steps[0];

  it("takes back an AI's change and keeps what the person typed since", () => {
    const a = base();
    const b = edit(a, (r) => (r.info.name = "Ada Lovelace"));
    const now = edit(b, (r) => (r.info.subtitle = "Engineer"));
    const out = undoStep(now, stepOf(a, b));
    expect(out).toMatchObject({ done: true, partial: false });
    expect(out.resume.info.name).toBe("Ada Byron");
    expect(out.resume.info.subtitle).toBe("Engineer");
  });

  it("keeps a place changed again since, and says the undo was partial", () => {
    const a = base();
    const b = edit(a, (r) => {
      r.info.name = "Ada Lovelace";
      r.info.subtitle = "Analyst";
    });
    const now = edit(b, (r) => (r.info.name = "Countess Ada"));
    const out = undoStep(now, stepOf(a, b));
    expect(out).toMatchObject({ done: true, partial: true });
    expect(out.resume.info.name).toBe("Countess Ada");
    expect(out.resume.info.subtitle).toBe("");
  });

  it("does nothing when everything the step changed was changed again", () => {
    const a = base();
    const b = edit(a, (r) => (r.info.name = "Ada Lovelace"));
    const now = edit(b, (r) => (r.info.name = "Someone else"));
    const out = undoStep(now, stepOf(a, b));
    expect(out).toMatchObject({ done: false, partial: false });
    expect(out.resume).toBe(now);
  });

  it("takes back one bullet and keeps a bullet the person changed since", () => {
    const a = base();
    const b = edit(a, (r) => (r.experience[0].expdesc = "Built the ledger\nCut costs 35%"));
    const now = edit(b, (r) => (r.experience[0].expdesc = "Built the whole ledger\nCut costs 35%"));
    const out = undoStep(now, stepOf(a, b));
    expect(out.resume.experience[0].expdesc).toBe("Built the whole ledger\nCut costs 20%");
  });

  it("takes away an entry the AI added, keeping an edit to another entry", () => {
    const a = base();
    const b = edit(a, (r) => r.experience.splice(1, 0, { postname: "Lead", company: "Nimbus", from: "2020", to: "2021", expdesc: "" }));
    const now = edit(b, (r) => (r.experience[0].postname = "Senior Engineer"));
    const out = undoStep(now, stepOf(a, b));
    expect(out.done).toBe(true);
    expect(out.resume.experience.map((e) => e.company)).toEqual(["Ledgerline", "Acme"]);
    expect(out.resume.experience[0].postname).toBe("Senior Engineer");
  });

  it("puts back an entry the AI took away, keeping an edit to another entry", () => {
    const a = base();
    const b = edit(a, (r) => r.experience.splice(0, 1));
    const now = edit(b, (r) => (r.experience[0].to = "2021"));
    const out = undoStep(now, stepOf(a, b));
    expect(out.resume.experience.map((e) => e.company)).toEqual(["Ledgerline", "Acme"]);
    expect(out.resume.experience[1].to).toBe("2021");
  });

  it("leaves a list alone when it was resized since", () => {
    const a = base();
    const b = edit(a, (r) => (r.skills = ["Go", "SQL", "Rust"]));
    const now = edit(b, (r) => (r.skills = ["Go", "SQL", "Rust", "C"]));
    expect(undoStep(now, stepOf(a, b)).done).toBe(false);
  });

  it("undoing an undo puts the change back", () => {
    const a = base();
    const b = edit(a, (r) => (r.info.name = "Ada Lovelace"));
    const undone = undoStep(b, stepOf(a, b)).resume;
    const back = undoStep(undone, stepOf(b, undone, { who: "person", undo: true, undoes: 1 }));
    expect(back.resume.info.name).toBe("Ada Lovelace");
  });
});

describe("words", () => {
  it("labels a step by its first change and counts the rest", () => {
    const a = base();
    const one = record(emptyLog(), a, edit(a, (r) => (r.info.name = "Ada Lovelace")), ai, 0).steps[0];
    expect(stepLabel(one)).toBe("About you › name changed");
    expect(aiToastText(one)).toBe("Your AI changed About you › name");
    const three = record(emptyLog(), a, edit(a, (r) => (r.skills = ["Rust"])), ai, 0).steps[0];
    expect(three.changes).toHaveLength(3);
    expect(stepLabel(three)).toBe(`${three.changes[0].text}, and 2 more`);
    expect(aiToastText(three)).toBe("Your AI made 3 changes");
  });
});
