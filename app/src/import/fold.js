// Lower case with accents taken off, one character for one character, so a
// position found in the folded text is the same position in the original.
const FROM = "àáâãäåāăąçćčďđèéêëēėęěğìíîïīįıłñńňòóôõöøōőŕřśšşșţťțùúûüūůűųýÿźżžß";
const TO___ = "aaaaaaaaacccddeeeeeeeegiiiiiiilnnnoooooooorrssssttuuuuuuuuyyzzzs";
const MAP = new Map([...FROM].map((c, i) => [c, TO___[i]]));
export const fold = (text) => [...text.toLowerCase()].map((c) => MAP.get(c) ?? c).join("");
// For comparing phrases: folded, punctuation gone, words single-spaced.
export const plain = (text) =>
  fold(text)
    .replace(/&/g, " and ")
    .replace(/['’`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
