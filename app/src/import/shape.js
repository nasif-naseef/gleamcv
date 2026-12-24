import { titleScore } from "./words.js";

// What a line looks like, shared by the recognisers and the reader of the top of the page.

// In capitals, with at least three letters.
export const caps = (t) => t.replace(/[^\p{L}]/gu, "").length >= 3 && t === t.toUpperCase() && t !== t.toLowerCase();

export const PARTICLE = /^(?:van|von|de|del|della|der|den|da|di|dos|das|du|la|le|bin|ibn|al|el|y|e|st\.?|ter|ten)$/i;
// Two to five capitalised words that are not a job title: a person's name.
export const nameLike = (text) => {
  if (text.length > 44 || /[\d@:/]/.test(text) || /[.!?]$/.test(text)) return false;
  const words = text.split(/\s+/);
  if (words.length < 2 || words.length > 5) return false;
  if (titleScore(text) > 0) return false;
  return words.every((w) => /^\p{Lu}[\p{L}.'’-]*$/u.test(w) || PARTICLE.test(w));
};
