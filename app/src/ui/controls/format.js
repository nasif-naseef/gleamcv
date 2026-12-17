// Formatting keys in a writing box: Ctrl or Cmd with B (bold), I (italic) or K
// (link) wraps the selection in the markers the page understands
// (**bold**, *italic*, [text](url); see resume/inline.jsx).
const WRAP = { b: ["**", "**"], i: ["*", "*"], k: ["[", "](https://)"] };

// Returns the new text and where to select afterwards, or null when the key is not a formatting key.
export function wrapSelection(event, value) {
  const keys = WRAP[event.key.toLowerCase()];
  if (!keys || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return null;
  const el = event.currentTarget;
  const a = el.selectionStart;
  const b = el.selectionEnd;
  const [open, close] = keys;
  const inner = value.slice(a, b) || (event.key.toLowerCase() === "k" ? "link text" : "");
  return { text: value.slice(0, a) + open + inner + close + value.slice(b), from: a + open.length, to: a + open.length + inner.length };
}
