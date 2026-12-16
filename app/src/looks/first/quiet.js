import { defineLook } from "../record";

export default defineLook({
  id: "quiet",
  name: "Quiet",
  tier: "safe",
  fits: ["next-job", "care", "formal"],
  summary: "A calm page with section names in a left rail and hairlines between sections.",
  head: "plain",
  body: "rail",
  section: "rule-above",
  entry: "stack",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Mona Sans", "Mona Sans"],
    ["Source Serif 4", "IBM Plex Sans"],
    ["Instrument Serif", "Source Serif 4"],
  ],
  colours: [
    ["#005d8b", "#04729e"],
    ["#08633d", "#307954"],
    ["#934319", "#aa5c37"],
    ["#982f49", "#b04b60"],
    ["#444e5e", "#5f6a7a"],
    ["#6a3975", "#83548e"],
  ],
  size: 13.8,
  css: `--l-pad: 58px;
  --l-rail: 136px;
  --l-railgap: 32px;
  --l-sec: 18px;
  --l-ent: 11px;
  .r-name { font-size: 56px; font-weight: 500; letter-spacing: -0.045em; }
  &[data-name="long"] .r-name { font-size: 44px; }
  &[data-name="xlong"] .r-name { font-size: 34px; }
  .r-role { font-size: 17px; font-weight: 500; }
  .r-summary { font-size: 1.04em; max-inline-size: 70ch; }
  .r-contacts { margin-block-start: 10px; }
  .r-body { margin-block-start: 20px; }
  .r-section { padding-block-start: 13px; }
  .r-heading { font-size: 14px; font-weight: 600; color: var(--r-primary); }`,
});
