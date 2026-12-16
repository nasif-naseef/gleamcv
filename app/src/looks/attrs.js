// What the page root needs to draw a new template: its data-* attributes (one
// per part), the heading face, and a size class for a long name. Old templates
// get nothing here, so their markup is exactly what it was.
import { faceStack, headFont } from "./record";
import { wordSpacing } from "./faces";
import { fontStack } from "../resume/model";

// A name this long cannot be set at head size in one line; the parts shrink it.
// "mid" is only for a part that sets the name very large (the headline head shrinks it a little).
export const MID_NAME = 16;
export const LONG_NAME = 24;
export const XLONG_NAME = 32;
export const nameSize = (name) => {
  const n = [...String(name ?? "").trim()].length;
  return n > XLONG_NAME ? "xlong" : n > LONG_NAME ? "long" : n > MID_NAME ? "mid" : undefined;
};

// { className, attrs, vars } to spread on the root. `letter` keeps only the head.
export function lookRoot(template, theme, name, { letter = false } = {}) {
  const look = template.look;
  if (!look) {
    // An old world's second font: data-headfont, as before (it was data-head).
    return { className: "", attrs: { "data-headfont": template.head ? "" : undefined }, vars: { "--r-head": template.head ? fontStack(template.head, theme.language) : undefined } };
  }
  const headFace = headFont(look, theme.fontFamily);
  const head = fontStack(headFace, theme.language);
  return {
    className: " resume--look",
    attrs: {
      "data-look": look.id,
      "data-head": look.head,
      "data-name": nameSize(name),
      ...(letter ? {} : { "data-body": look.body, "data-section": look.section, "data-entry": look.entry, "data-tags": look.tags, "data-bullet": look.bullet }),
    },
    // Word-spacing that keeps the gaps wide enough for text to be read back with
    // spaces (faces.js wordSpacing); headings are tracked tighter, so they get more.
    vars: { "--r-head": head, "--l-ws": `${wordSpacing(theme.fontFamily)}em`, "--l-wsh": `${wordSpacing(headFace, -0.036)}em` },
  };
}
export { faceStack };
