import { beforeBody } from "./body.js";

// A short line set in the document's heading style, in a column where a heading we know was already seen:
// a part of the person's own, named by the heading.
export default {
  name: "styled",
  isPart(lines, i, { seen }) {
    const l = lines[i];
    return l.style === "heading" && l.text.length <= 40 && seen.has(l.col) && beforeBody(lines, i) ? { custom: true } : null;
  },
};
