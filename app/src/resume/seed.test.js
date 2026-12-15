import { describe, expect, it } from "vitest";
import { contrastOnWhite } from "./contrast";
import { normalizeResume } from "./model";
import { NUDGES, applyCard, dealStyles, newSeed } from "./seed";
import { TEMPLATES } from "./templates";
import { editedStyle } from "./styles";

const keyOf = (c) => `${c.template}|${c.primary}|${c.secondary}`;

describe("dealing styles from a seed", () => {
  it("deals the same hand for the same seed, and a different one for another", () => {
    const a = dealStyles({ seed: "harbour-7" });
    expect(a.cards).toHaveLength(3);
    expect(dealStyles({ seed: "harbour-7" })).toEqual(a);
    expect(dealStyles({ seed: "harbour-8" }).cards.map(keyOf)).not.toEqual(a.cards.map(keyOf));
  });

  it("only deals what prints well: known templates, fonts and options, and colours that pass contrast", () => {
    for (let i = 0; i < 40; i++) {
      for (const card of dealStyles({ seed: `s${i}` }).cards) {
        expect(TEMPLATES[card.template]).toBeDefined();
        expect(contrastOnWhite(card.primary)).toBeGreaterThanOrEqual(4.5);
        expect(contrastOnWhite(card.secondary)).toBeGreaterThanOrEqual(3);
        expect(card.primary).toMatch(/^#[0-9a-f]{6}$/);
        expect(card.label).toMatch(/\w/);
        expect(card.code).toMatch(/^[a-z0-9]{6}$/);
      }
    }
  });

  it("deals three different templates in a hand", () => {
    for (let i = 0; i < 20; i++) {
      const templates = dealStyles({ seed: `t${i}` }).cards.map((c) => c.template);
      expect(new Set(templates).size).toBe(3);
    }
  });

  it("re-rolls to a fresh hand that repeats none of the cards already shown", () => {
    const first = dealStyles({ seed: "abc" });
    const second = dealStyles({ seed: "abc", round: 1, exclude: first.cards.map((c) => c.code) });
    expect(second.cards.map((c) => c.code)).not.toContain(first.cards[0].code);
    expect(second.cards.map(keyOf).some((k) => first.cards.map(keyOf).includes(k))).toBe(false);
  });

  it("steers the hand with nudges", () => {
    const seeds = Array.from({ length: 15 }, (_, i) => `n${i}`);
    const cards = (nudges) => seeds.flatMap((seed) => dealStyles({ seed, nudges }).cards);
    expect(cards(["serif"]).every((c) => ["Source Serif 4 Variable", "Georgia"].includes(c.fontFamily))).toBe(true);
    expect(cards(["sans"]).every((c) => !["Source Serif 4 Variable", "Georgia"].includes(c.fontFamily))).toBe(true);
    expect(cards(["two-column"]).every((c) => TEMPLATES[c.template].layout === "two-column")).toBe(true);
    expect(cards(["denser"]).every((c) => c.spacing === "compact")).toBe(true);
    expect(cards(["airier"]).every((c) => c.spacing === "relaxed")).toBe(true);
    const hue = (hex) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
      if (!d) return null;
      const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      return (h * 60 + 360) % 360;
    };
    expect(cards(["cooler"]).every((c) => hue(c.secondary) >= 150 && hue(c.secondary) <= 280)).toBe(true);
    expect(cards(["warmer"]).every((c) => hue(c.secondary) <= 70 || hue(c.secondary) >= 330)).toBe(true);
    expect(NUDGES.map((n) => n.id)).toEqual(expect.arrayContaining(["quieter", "bolder", "denser", "airier", "warmer", "cooler", "serif", "sans", "one-column", "two-column"]));
  });

  it("drops nudges that pull opposite ways, keeping the later one", () => {
    expect(dealStyles({ seed: "x", nudges: ["serif", "sans"] }).nudges).toEqual(["sans"]);
  });

  it("favours the mode's recommended templates", () => {
    const counts = {};
    for (let i = 0; i < 60; i++) for (const c of dealStyles({ seed: `m${i}`, mode: "student" }).cards) counts[c.template] = (counts[c.template] ?? 0) + 1;
    expect(counts.card ?? 0).toBeGreaterThan(counts.ledger ?? 0);
  });

  it("makes a seed to share", () => {
    expect(newSeed(() => 0.5)).toMatch(/^[a-z]+-[a-z]+-\d+$/);
  });
});

describe("applying a card", () => {
  it("puts the card's template and look on the resume, as changes kept for that template", () => {
    const resume = normalizeResume({ info: { name: "Ada" }, mode: "professional" });
    const card = dealStyles({ seed: "apply-me" }).cards[0];
    const applied = applyCard(resume, card);
    expect(applied.theme).toMatchObject({ template: card.template, styledFor: card.template, primary: card.primary, fontFamily: card.fontFamily, activeIndex: -1 });
    expect(editedStyle(applied)).toMatchObject({ primary: card.primary });
    expect(applied.info.name).toBe("Ada");
  });
  it("keeps a template's own spacing unless a nudge asks for denser or airier", () => {
    for (let round = 0; round < 30; round++) {
      for (const card of dealStyles({ seed: "fit", round }).cards) {
        if (card.template === "label" || card.template === "ledger") expect(card.spacing).toBe("compact");
      }
    }
  });
});
