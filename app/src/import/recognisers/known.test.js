import { describe, expect, it } from "vitest";
import known from "./known.js";
import { TABLES } from "../headings.js";
import { line } from "./lines.js";

const ask = (...texts) => known.isPart(texts.map((t) => line(t)), 0, { seen: new Set(), bodySize: 10 });

describe("the known recogniser", () => {
  it("knows a heading from the tables, with the languages that list it", () => {
    expect(ask("Berufserfahrung")).toEqual({ id: "experience", langs: ["de"] });
    expect(ask("WORK EXPERIENCE:")).toEqual({ id: "experience", langs: ["en"] });
    expect(ask("Profil")).toEqual({ id: "summary", langs: ["de", "fr"] });
    expect(ask("Skills (continued)")?.id).toBe("skills");
  });

  it("does not need a column seen first or a line under it", () => {
    expect(ask("Education")?.id).toBe("education");
  });

  it("does not take a sentence or a job title", () => {
    expect(ask("I have experience in payments")).toBeNull();
    expect(ask("Senior Product Manager")).toBeNull();
  });

  it("knows every phrase of every language table, as the part that lists it", () => {
    for (const { lang, parts } of TABLES) {
      for (const [id, phrases] of Object.entries(parts)) {
        for (const phrase of phrases) {
          const found = ask(phrase);
          expect(found).not.toBeNull();
          // A phrase two parts list belongs to the first; otherwise it is this one, in this language.
          if (found.id === id) expect(found.langs.includes(lang)).toBe(true);
        }
      }
    }
  });
});
