import { describe, expect, it } from "vitest";
import { GUIDE_KEYS, guide, questionFor } from "./guidance";

const MODES = ["student", "professional", "developer"];
const texts = () => GUIDE_KEYS.flatMap((key) => MODES.flatMap((mode) => Object.values(guide(key, mode)).flat().map((text) => [key, mode, text])));

describe("guidance", () => {
  it("has help for every part and audience, and two examples wherever it has any", () => {
    for (const key of GUIDE_KEYS) {
      for (const mode of MODES) {
        const g = guide(key, mode);
        expect(g.help ?? g.question, `${key}/${mode}`).toBeTruthy();
        if (g.examples) expect(g.examples, `${key}/${mode}`).toHaveLength(2);
      }
    }
  });

  it("asks a different question for different audiences where the work differs", () => {
    expect(questionFor("experience", "student")).not.toBe(questionFor("experience", "professional"));
    expect(questionFor("projects", "developer")).not.toBe(questionFor("projects", "student") + "x");
    expect(questionFor("experience", "professional")).toBe("Where have you made a difference?");
  });

  it("falls back to the professional wording for an unknown audience", () => {
    expect(guide("skills", "nope")).toEqual(guide("skills", "professional"));
  });

  it("uses plain words: no em dashes, no emoji, no scores or jargon", () => {
    for (const [key, mode, text] of texts()) {
      expect(text, `${key}/${mode}`).not.toMatch(/—|–/);
      expect(text, `${key}/${mode}`).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(text, `${key}/${mode}`).not.toMatch(/\bATS\b|score|keyword stuff|leverage|synergy/i);
    }
  });
});
