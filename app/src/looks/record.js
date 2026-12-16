// A template record: everything a template is, as plain data. The parts it
// picks are CSS in parts/*.css (see parts.js); `css` is its own finishing
// touch (scope.js). A record has no code and loads no CSS, so the engine, the
// hosted server and the tests can read it.
//
//   id        kebab-case, unique, never changes (it is saved in people's resumes)
//   name      what the gallery calls it; unique
//   tier      "safe" | "middle" | "daring" (see README.md)
//   fits      which jobs it suits (parts.js FITS); daring ones say who they are for
//   summary   one plain sentence, 20 to 110 characters
//   head body section entry tags bullet    one part of each (parts.js)
//   pairs     three [heading face, body face] pairs from faces.js; the first is the default
//   colours   six [primary, accent] pairs: primary 4.5:1 on white (text), accent 3:1 (marks)
//   size      body text in px at "medium". Fit to page may use the "small" size (0.93 of it) only
//             when that is still 9.5pt, which takes 13.7px or more (fit.js)
//   spacing, margins   the page options it starts with
//   css       optional finish, scoped to this template
import { FACES, GENERIC, faceOf, isFace } from "./faces";
import { FITS, INCOMPATIBLE, PART_KINDS, PARTS, SIDE_SECTIONS, TIERS, hasSide } from "./parts";
import { lintFinish } from "./scope";
import { MINIMUM, worstContrastOnWhite } from "../resume/contrast";
import { contrastProblems } from "./contrast";

export const TEXT_MIN_PT = 9.5;

// The record, completed: its layout (one or two columns) follows its body.
export function defineLook(spec) {
  const two = hasSide(spec.body);
  return Object.freeze({
    size: 13.8,
    spacing: "normal",
    margins: "normal",
    ...spec,
    layout: two ? "two-column" : "single",
    ...(two ? { side: spec.side ?? SIDE_SECTIONS } : {}),
  });
}

// The heading face for a body face: the pair that has it, else the body face itself.
export function headFont(look, fontFamily) {
  return look.pairs.find(([, body]) => body === fontFamily)?.[0] ?? fontFamily;
}

// The CSS font stack for a face name, with its generic family.
export const faceStack = (family) => `"${family}", ${GENERIC[faceOf(family)?.kind] ?? "sans-serif"}`;

const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

// Everything wrong with a record, as plain sentences. Empty: it is sound.
export function lookProblems(look) {
  const out = [];
  const say = (m) => out.push(`${look.id ?? "?"}: ${m}`);
  if (!ID.test(look.id ?? "")) say("id must be kebab-case");
  if (!look.name?.trim()) say("needs a name");
  if (!TIERS.includes(look.tier)) say(`tier must be one of ${TIERS.join(", ")}`);
  if (!Array.isArray(look.fits) || look.fits.length < 1 || look.fits.length > 4 || look.fits.some((f) => !(f in FITS))) say(`fits needs one to four of: ${Object.keys(FITS).join(", ")}`);
  if (!/^[A-Z].{18,108}[.]$/.test(look.summary ?? "")) say("summary must be one sentence of 20 to 110 characters, ending in a full stop");
  if (/[—–]/.test(`${look.name}${look.summary}`)) say("no dashes in the name or summary");
  for (const kind of PART_KINDS) {
    if (!(look[kind] in PARTS[kind])) say(`${kind} "${look[kind]}" is not a part (${Object.keys(PARTS[kind]).join(", ")})`);
  }
  for (const [kind, why, test] of INCOMPATIBLE) if (look.head && test(look)) say(`${kind} "${look[kind]}" does not work with body "${look.body}": ${why}`);
  if (!Array.isArray(look.pairs) || look.pairs.length !== 3) say("needs three font pairs");
  else {
    for (const pair of look.pairs) if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(isFace)) say(`font pair ${JSON.stringify(pair)} must name two bundled faces`);
    const bodies = look.pairs.map((p) => p[1]);
    if (new Set(bodies).size !== 3) say("the three pairs need three different body faces (the body face is what is saved)");
    if (look.pairs.some((p) => faceOf(p[1])?.kind === "mono" && look.tags !== "mono")) say("a monospaced body face is for tags only");
  }
  if (!Array.isArray(look.colours) || look.colours.length !== 6) say("needs six colour pairs");
  else {
    look.colours.forEach(([primary, accent], i) => {
      if (worstContrastOnWhite(primary) < MINIMUM.primary) say(`colour ${i + 1} primary ${primary} is under 4.5:1 on paper`);
      if (worstContrastOnWhite(accent) < MINIMUM.secondary) say(`colour ${i + 1} accent ${accent} is under 3:1 on paper`);
    });
    if (new Set(look.colours.map((c) => c.join())).size !== 6) say("the six colours must differ");
    for (const problem of contrastProblems(look)) say(problem);
  }
  if (!(look.size >= 12 && look.size <= 15)) say("size must be between 12 and 15 px");
  for (const problem of lintFinish(look.css, { families: FACES.map((f) => f.family) })) say(`css: ${problem}`);
  return out;
}

// The text size in points at a page option, for the "never under 9.5pt" rule.
export const TEXT_ZOOM = { small: 0.93, medium: 1, large: 1.07 };
export const bodyPoints = (look, size = "medium") => look.size * (TEXT_ZOOM[size] ?? 1) * 0.75;
