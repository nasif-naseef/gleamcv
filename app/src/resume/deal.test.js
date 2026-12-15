import { describe, expect, it } from "vitest";
import { ASK_AFTER, USUAL, applyCard, changeCard, dealStyles, readSteer } from "./deal";
import { TEMPLATES } from "./templates";
import { SERIF_FONTS, emptyResume } from "./model";
import { worstContrastOnWhite } from "./contrast";

const roles = (hand) => hand.cards.map((c) => c.role);
const isSerif = (c) => [c.fontFamily, TEMPLATES[c.template].head].some((f) => SERIF_FONTS.includes(f));

describe("a hand", () => {
  it("is the dealt look, Shortlist's pick, two challengers and the usual", () => {
    const hand = dealStyles({ seed: "early-summit-84" });
    expect(roles(hand)).toEqual(["dealt", "pick", "challenger", "challenger", "usual"]);
    expect(hand.cards.at(-1).template).toBe(USUAL);
    for (const c of hand.cards) {
      expect(TEMPLATES[c.template]).toBeTruthy();
      expect(c.thesis).toMatch(/\.$/);
      expect(c.risk).toMatch(/\.$/);
    }
    expect(hand.cards.filter((c) => c.role === "challenger").every((c) => c.verdict)).toBe(true);
  });

  it("puts every card except the usual on its own layout", () => {
    for (const seed of ["a", "b", "calm-river-12", "noble-atlas-40"]) {
      const bases = dealStyles({ seed }).cards.slice(0, 4).map((c) => TEMPLATES[c.template].base);
      expect(new Set(bases).size).toBe(4);
    }
  });

  it("deals the same hand from the same seed, and another from another seed", () => {
    expect(dealStyles({ seed: "keen-comet-31" })).toEqual(dealStyles({ seed: "keen-comet-31" }));
    expect(dealStyles({ seed: "keen-comet-31" }).cards[0].code).not.toBe(dealStyles({ seed: "keen-comet-32" }).cards[0].code);
  });

  it("never repeats a look on a re-roll, and asks what's missing after two", () => {
    const seen = [];
    for (let round = 0; round <= ASK_AFTER; round++) {
      const hand = dealStyles({ seed: "brisk-meadow-55", round, exclude: seen });
      const codes = hand.cards.filter((c) => c.role !== "usual").map((c) => c.code);
      for (const code of codes) expect(seen).not.toContain(code);
      seen.push(...codes);
      expect(Boolean(hand.ask)).toBe(round >= ASK_AFTER);
    }
  });

  it("says when every look for a steer has been shown", () => {
    const seen = [];
    let hand;
    for (let round = 0; round < 40; round++) {
      hand = dealStyles({ seed: "x", round, exclude: seen, steer: "serif, two columns" });
      if (hand.exhausted) break;
      seen.push(...hand.cards.filter((c) => c.role !== "usual").map((c) => c.code));
    }
    expect(hand.exhausted).toBe(true);
  });
});

describe("steering", () => {
  it("reads plain words, and keeps the ones it can't use", () => {
    const { want, unknown } = readSteer("warmer, serif, fits on one page, zebra");
    expect(want).toMatchObject({ warmth: "warm", serif: true, dense: true });
    expect(unknown).toEqual(["zebra"]);
    expect(readSteer("two columns, navy").want).toMatchObject({ columns: 2, hue: 220 });
    expect(readSteer("something like a ferry").want.words).toEqual(["ferry"]);
  });

  it("keeps to serif or sans and to the columns asked for", () => {
    const serif = dealStyles({ seed: "s", steer: "serif" }).cards.filter((c) => c.role !== "usual");
    expect(serif.every(isSerif)).toBe(true);
    const two = dealStyles({ seed: "s", steer: "two columns" }).cards.filter((c) => c.role !== "usual");
    expect(two.every((c) => TEMPLATES[c.template].layout === "two-column")).toBe(true);
  });

  it("leans warmer, and toward a named look", () => {
    const warm = Array.from({ length: 20 }, (_, i) => dealStyles({ seed: `w${i}`, steer: "warmer" }).cards[0]);
    const hue = (hex) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
      if (!d) return -1;
      return ((max === r ? (g - b) / d + 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60) % 360;
    };
    const share = warm.filter((c) => { const h = hue(c.secondary); return h >= 0 && (h < 75 || h >= 320); }).length;
    expect(share).toBeGreaterThanOrEqual(15);
    const ferry = Array.from({ length: 10 }, (_, i) => dealStyles({ seed: `f${i}`, steer: "ferry" }).cards[0].template);
    expect(ferry.filter((t) => t.includes("ferry")).length).toBeGreaterThan(5);
  });

  it("deals quieter looks when safer and louder ones when bolder", () => {
    const banners = (register) =>
      Array.from({ length: 30 }, (_, i) => dealStyles({ seed: `r${i}`, register }).cards[0])
        .filter((c) => ["banner", "sidebar", "accent", "boxed", "ledger"].includes(TEMPLATES[c.template].base)).length;
    expect(banners("bolder")).toBeGreaterThan(banners("safer"));
  });
});

describe("a card with a change", () => {
  const base = dealStyles({ seed: "lucid-garden-20" }).cards[0];

  it("gets darker, serif and tighter, and stays legible for colour-blind readers", () => {
    const { card, unknown } = changeCard(base, "this one but darker, in a serif, fits on one page");
    expect(unknown).toEqual([]);
    expect(card.code).not.toBe(base.code);
    expect(card.change).toBe("darker, in a serif, tighter");
    expect(SERIF_FONTS).toContain(card.fontFamily === base.fontFamily && SERIF_FONTS.includes(base.fontFamily) ? base.fontFamily : card.fontFamily);
    expect(card.spacing).toBe("compact");
    expect(worstContrastOnWhite(card.primary)).toBeGreaterThanOrEqual(4.5);
    expect(worstContrastOnWhite(card.secondary)).toBeGreaterThanOrEqual(3);
  });

  it("takes a colour by name, and keeps it legible", () => {
    const { card } = changeCard(base, "but yellow");
    expect(card.change).toBe("in yellow");
    expect(worstContrastOnWhite(card.secondary)).toBeGreaterThanOrEqual(3);
  });

  it("goes on the resume as changes to its template", () => {
    const { card } = changeCard(base, "darker");
    const theme = applyCard(emptyResume(), card).theme;
    expect(theme.template).toBe(base.template);
    expect(theme.primary).toBe(card.primary);
    expect(theme.activeIndex).toBe(-1);
  });
});
