// A template's own finishing CSS (`css` in its record): what the parts cannot
// say. It is wrapped in the template's own selector, so it can only change
// that template's page, and checked against the rules of the folder: logical
// properties only, no text that prints, nothing that moves the text order.

export const scopeSelector = (id) => `.resume.resume--look[data-look="${id}"]`;

// The finish as the page gets it: one block, nested in the template's selector
// (CSS nesting). The selector has more weight than any part, so a finish wins.
export const scopeFinish = (id, css) => (css?.trim() ? `${scopeSelector(id)} {\n${css.trim()}\n}` : "");

// Physical properties and values with a logical form.
const PHYSICAL_PROP = /^(?:top|right|bottom|left|margin-(?:top|right|bottom|left)|padding-(?:top|right|bottom|left)|border-(?:top|right|bottom|left)(?:-[a-z]+)?|border-(?:top|bottom)-(?:left|right)-radius|float|clear|overflow-[xy])$/;
const PHYSICAL_VALUE = [
  ["text-align", /^(?:left|right)$/],
  ["float", /./],
  ["clear", /^(?:left|right)$/],
  ["background-position", /\b(?:left|right)\b/],
  ["object-position", /\b(?:left|right)\b/],
  ["resize", /^(?:horizontal|vertical)$/],
];
const TYPED_TEXT = /\.r-(?:name|role|summary|item-title|org|meta|desc|bullets|achievements|skill|skills|lang|level|dates)\b/;
const GLOBAL_SELECTOR = /(^|[\s,>+~(])(?::root|html|body|\*)(?=[\s,>+~{:.[)]|$)/;

// Splits css into rules: { selector, body }, nested rules included (flattened).
function* rules(css) {
  const stack = [];
  let buf = "";
  for (const ch of css) {
    if (ch === "{") {
      stack.push({ selector: buf.trim(), body: "" });
      buf = "";
    } else if (ch === "}") {
      const top = stack.pop();
      if (!top) throw new Error("A closing brace has no opening one.");
      top.body += buf;
      buf = "";
      yield top;
      if (stack.length) stack[stack.length - 1].body += " ";
    } else {
      buf += ch;
      // A bare declaration (`--l-pad: 66px;`) applies to the page root: it is checked like any other.
      if (stack.length === 0 && ch === ";") {
        yield { selector: "", body: buf };
        buf = "";
      }
    }
  }
  if (stack.length) throw new Error("A block is not closed.");
  if (buf.trim()) yield { selector: "", body: buf };
}

const decls = (body) =>
  body
    .split(";")
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d) => {
      const at = d.indexOf(":");
      return at < 0 ? null : [d.slice(0, at).trim().toLowerCase(), d.slice(at + 1).trim()];
    })
    .filter(Boolean);

// Problems in a template's finish, as plain sentences. Empty: fine.
export function lintFinish(css, { families = [] } = {}) {
  const out = [];
  if (!css?.trim()) return out;
  css = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const at = css.match(/@(import|font-face|charset|page|namespace|property|keyframes)\b/);
  if (at) out.push(`@${at[1]} is not allowed in a finish.`);
  if (/url\(\s*["']?(?:https?:)?\/\//i.test(css)) out.push("A finish may not load anything from the web.");
  if (/!important/i.test(css)) out.push("!important is not allowed: the finish already outranks every part.");
  let list;
  try {
    list = [...rules(css)];
  } catch (e) {
    return [...out, e.message];
  }
  for (const { selector, body } of list) {
    if (selector && GLOBAL_SELECTOR.test(selector)) out.push(`Selector "${selector}" reaches outside the page.`);
    const pseudo = /::(?:before|after|marker)\s*$/.test(selector);
    for (const [prop, value] of decls(body)) {
      if (PHYSICAL_PROP.test(prop)) out.push(`${prop} is physical: use the logical form (margin-inline-start, inset-inline-end, border-block-end).`);
      for (const [p, re] of PHYSICAL_VALUE) if (prop === p && re.test(value)) out.push(`${prop}: ${value} is physical: use start or end.`);
      if (prop === "position" && /^(?:fixed|sticky)$/.test(value)) out.push(`position: ${value} is not allowed on a printed page.`);
      if (prop === "position" && /^(?:absolute|relative)$/.test(value) && !pseudo) out.push(`position: ${value} on text moves it in the PDF's text order: use it only on ::before and ::after.`);
      if (prop === "content" && /[\p{L}\p{N}]/u.test(value.replace(/^(?:attr|counter|counters)\(.*\)$/, ""))) out.push(`content: ${value} would print text into the PDF.`);
      if (prop === "text-transform" && value !== "none" && TYPED_TEXT.test(selector)) out.push(`text-transform on ${selector} changes the words the person typed.`);
      if (prop === "letter-spacing") {
        const em = value.match(/^(-?[\d.]+)em$/);
        if (em && Number(em[1]) > 0.08) out.push(`letter-spacing: ${value} is wider than 0.08em, which parsers read as separate letters.`);
        if (/px$/.test(value) && Number.parseFloat(value) > 1.2) out.push(`letter-spacing: ${value} is too wide.`);
      }
      if (prop === "font-family" && !/var\(--/.test(value)) {
        for (const name of value.split(",").map((n) => n.trim().replace(/^["']|["']$/g, ""))) {
          if (!name || /^(?:serif|sans-serif|monospace|ui-monospace|inherit)$/.test(name)) continue;
          if (!families.includes(name)) out.push(`font-family ${name} is not one of the bundled faces.`);
        }
      }
    }
  }
  return out;
}
