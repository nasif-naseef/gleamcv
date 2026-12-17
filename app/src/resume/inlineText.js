// The inline formatting syntax, without React: **bold**, *italic* and
// [link text](url). inline.jsx renders it; this module is the plain-text half,
// also used by the command-line engine (which has no React).
export const TOKEN = /\*\*(?=\S)([^*]*?\S)\*\*|\*(?=\S)([^*]*?\S)\*|\[([^\]\n[]{1,300})\]\(([^)\s]{1,2000})\)/g;

// The same text with the markers removed, for places that need plain text.
export function stripInline(text) {
  return text.replace(TOKEN, (whole, bold, italic, label) => bold ?? italic ?? label ?? whole);
}
