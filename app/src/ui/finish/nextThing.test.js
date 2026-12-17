import { describe, expect, it } from "vitest";
import { byNextThing, nextThing } from "./nextThing";

const now = "2026-12-16T09:00";
const job = (o) => ({ id: "x", status: "applied", date: "", followUp: "", interviews: [], ...o });

describe("next thing to do", () => {
  it("names the coming interview before a later follow-up", () => {
    const n = nextThing(job({ followUp: "2026-12-30", interviews: [{ id: "a", when: "2026-12-18T10:30" }] }), now);
    expect(n).toEqual({ at: "2026-12-18T10:30", text: "Interview, Fri 18 Dec, 10:30" });
  });
  it("skips interviews in the past", () => {
    expect(nextThing(job({ interviews: [{ id: "a", when: "2026-12-10T10:30" }] }), now).at).toBe("");
  });
  it("says a follow-up is due", () => {
    expect(nextThing(job({ followUp: "2026-12-14" }), now).text).toMatch(/^Follow up now/);
  });
  it("orders soonest first, open before closed", () => {
    const list = [
      job({ id: "closed", status: "rejected", followUp: "2026-12-01" }),
      job({ id: "none" }),
      job({ id: "late", followUp: "2026-12-30" }),
      job({ id: "soon", followUp: "2026-12-17" }),
    ];
    expect(byNextThing(list, now).map((r) => r.job.id)).toEqual(["soon", "late", "none", "closed"]);
  });
});
