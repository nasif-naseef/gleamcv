import { describe, expect, it } from "vitest";
import { emptyResume, normalizeResume } from "./model";
import { LIMIT, MERGE_MS, aiToastText, emptyLog, findStep, record } from "./changelog";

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

describe("aiToastText", () => {
  it("names the one change an AI made, or counts them", () => {
    const a = base();
    const one = record(emptyLog(), a, edit(a, (r) => (r.info.name = "Ada Lovelace")), ai, 0).steps[0];
    expect(aiToastText(one)).toBe("Your AI changed About you › name");
    const three = record(emptyLog(), a, edit(a, (r) => (r.skills = ["Rust"])), ai, 0).steps[0];
    expect(three.changes).toHaveLength(3);
    expect(aiToastText(three)).toBe("Your AI made 3 changes");
  });
});
