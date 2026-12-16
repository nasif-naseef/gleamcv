import { defineLook } from "../record";

export default defineLook({
  id: "bench",
  name: "Bench",
  tier: "safe",
  fits: ["tech","next-job","first-job"],
  summary: "Name and role share one line, and each job takes a single line of its own.",
  head: "lead-line",
  body: "one",
  section: "run-in",
  entry: "inline",
  tags: "run",
  bullet: "square",
  pairs: [
    ["Archivo","Archivo"],
    ["Libre Franklin","Source Serif 4"],
    ["Mona Sans","Instrument Sans"],
  ],
  colours: [
    ["#393f9d","#535eb9"],
    ["#1d4e2b","#3c6a46"],
    ["#934319","#aa5c37"],
    ["#982f49","#b04b60"],
    ["#444e5e","#5f6a7a"],
    ["#005459","#1d7074"],
  ],
  size: 13.8,
  css: `--l-pad: 58px;
  .r-name { font-weight: 700; }
  .r-heading { font-size: 15px; }`,
});
