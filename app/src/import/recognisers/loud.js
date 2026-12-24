import { isDateOnly } from "../dates.js";
import { caps, nameLike } from "../shape.js";
import { beforeBody } from "./body.js";

// A short line in capitals (not one of a run of them, which is more likely a name or a title block) or in
// bigger type than the body, in a column where a heading we know was already seen: a part of the person's own.
export default {
  name: "loud",
  isPart(lines, i, { seen, bodySize }) {
    const l = lines[i];
    const next = lines[i + 1];
    const prev = lines[i - 1];
    const shouted = () =>
      caps(l.text) && l.text.replace(/[^\p{L}]/gu, "").length >= 5 && !caps(next.text) && !(prev && prev.col === l.col && caps(prev.text));
    const loud =
      seen.has(l.col) && next && !next.h && l.text.split(/\s+/).length <= 4 && !/\d/.test(l.text) && (shouted() || l.size >= bodySize * 1.15) &&
      !isDateOnly(l.text) && !nameLike(l.text);
    return loud && beforeBody(lines, i) ? { custom: true } : null;
  },
};
