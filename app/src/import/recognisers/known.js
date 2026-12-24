import { headingKind } from "../headings.js";

// A heading from the tables in headings/, in any of their languages: { id, langs }.
export default {
  name: "known",
  isPart: (lines, i) => headingKind(lines[i].text),
};
