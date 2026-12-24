import { headingKind } from "../headings.js";

// A heading of our own making needs a line under it that is not itself a heading we know.
export const beforeBody = (lines, i) => {
  const next = lines[i + 1];
  return Boolean(next) && !headingKind(next.text);
};
