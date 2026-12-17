import { describe, expect, it } from "vitest";
import { merge3 } from "./merge";

const base = { info: { name: "Jane", userdesc: "Summary" }, experience: [{ postname: "PM", expdesc: "One" }], skills: ["SQL"] };

describe("merge3", () => {
  it("keeps typing in one field and the agent's change in another", () => {
    const theirs = { ...base, info: { ...base.info, name: "Jane R" } };
    const mine = { ...base, info: { ...base.info, userdesc: "Summary TYPED" } };
    expect(merge3(base, theirs, mine).info).toEqual({ name: "Jane R", userdesc: "Summary TYPED" });
  });
  it("keeps typing inside an entry when the agent adds an entry", () => {
    const theirs = { ...base, experience: [...base.experience, { postname: "New", expdesc: "" }] };
    const mine = { ...base, experience: [{ postname: "PM", expdesc: "One TYPED" }] };
    expect(merge3(base, theirs, mine).experience).toEqual([{ postname: "PM", expdesc: "One TYPED" }, { postname: "New", expdesc: "" }]);
  });
  it("takes the agent's value when both changed the same field", () => {
    const theirs = { ...base, info: { ...base.info, name: "Agent" } };
    const mine = { ...base, info: { ...base.info, name: "Typed" } };
    expect(merge3(base, theirs, mine).info.name).toBe("Agent");
  });
  it("returns the page's resume when the agent changed nothing", () => {
    const mine = { ...base, skills: ["SQL", "Go"] };
    expect(merge3(base, base, mine)).toBe(mine);
  });
});
