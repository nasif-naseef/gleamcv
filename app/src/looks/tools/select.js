// Which templates a tool runs on, chosen in the page (the tools run the app's
// own modules in the browser, so Node never imports app code):
//   ids quiet,band      these ids
//   tier safe           one tier (safe, middle, daring)
//   (neither)           every new template
// and, for the parts sheet, a part: "head=band" draws that head on a plain
// template (the other parts at their quietest); "head=all" draws every head.
import { LOOKS } from "../index";
import { PARTS, partIds } from "../parts";
import { LEGACY_IDS, TEMPLATES } from "../../resume/templates";
import { templateStyle } from "../../resume/styles";

// An old template, shaped like a record so the same tools can draw it:
// `--legacy` (all of them) or `--ids boxed`.
const legacyLook = (id) => {
  const { primary, secondary, fontFamily } = templateStyle(id);
  return { id, name: TEMPLATES[id].label, tier: "legacy", colours: [[primary, secondary]], pairs: [[fontFamily, fontFamily]] };
};

export function selectLooks(args = {}) {
  let list = args.legacy ? LEGACY_IDS.map(legacyLook) : LOOKS;
  if (args.tier) list = list.filter((l) => l.tier === args.tier);
  if (args.ids) {
    const ids = String(args.ids).split(",");
    const find = (id) => LOOKS.find((l) => l.id === id) ?? (LEGACY_IDS.includes(id) ? legacyLook(id) : undefined);
    const unknown = ids.filter((id) => !find(id));
    if (unknown.length) throw new Error(`Unknown template id: ${unknown.join(", ")}`);
    list = ids.map(find);
  }
  return list;
}

// The quietest set of parts, to show one part against.
export const NEUTRAL = { head: "plain", body: "one", section: "plain", entry: "stack", tags: "run", bullet: "dash" };

// A record for "this part on a plain page". kind=all draws every part of a kind.
export function partSpecs(spec) {
  const [kind, id] = String(spec).split("=");
  if (!PARTS[kind]) throw new Error(`Unknown kind "${kind}". Use ${Object.keys(PARTS).join(", ")}.`);
  const ids = !id || id === "all" ? partIds(kind) : [id];
  for (const p of ids) if (!PARTS[kind][p]) throw new Error(`No ${kind} part "${p}". Use ${partIds(kind).join(", ")}.`);
  return ids.map((p) => ({
    id: `part-${kind}-${p}`,
    name: `${kind} ${p}`,
    tier: "safe",
    fits: ["next-job"],
    summary: `The ${kind} part ${p} on a plain page.`,
    ...NEUTRAL,
    [kind]: p,
    // A part that needs a column or rail brings its body along.
    ...(kind === "entry" ? {} : {}),
    pairs: [["Instrument Sans", "Instrument Sans"], ["Source Serif 4", "Source Serif 4"], ["IBM Plex Sans", "IBM Plex Sans"]],
    colours: [["#005d8b", "#04729e"], ["#08633d", "#307954"], ["#934319", "#aa5c37"], ["#982f49", "#b04b60"], ["#444e5e", "#5f6a7a"], ["#6a3975", "#83548e"]],
  }));
}
