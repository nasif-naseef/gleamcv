// A three-way merge of resumes, field by field, for an agent's edit that arrives while the page has
// typing the session has not seen yet.
//   base   the resume as the session last had it
//   theirs the agent's resume
//   mine   the resume on the page now (base plus what was typed since)
// Anything only one side changed is taken from that side, so typing is never overwritten and an
// agent's change is never blamed on the person. When both changed the same field, the agent's value
// wins: it is listed for review, and Undo brings the typed one back. Pure.

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

export function merge3(base, theirs, mine) {
  if (same(theirs, base)) return mine;
  if (same(mine, base)) return theirs;
  if (isObject(base) && isObject(theirs) && isObject(mine)) {
    const out = {};
    for (const key of new Set([...Object.keys(base), ...Object.keys(theirs), ...Object.keys(mine)])) {
      const value = merge3(base[key], theirs[key], mine[key]);
      if (value !== undefined) out[key] = value;
    }
    return out;
  }
  // Lists are merged by place only when the person edited in place and the agent kept the length or
  // added to the end. Otherwise the list was changed in structure on both sides.
  if (Array.isArray(base) && Array.isArray(theirs) && Array.isArray(mine) && mine.length === base.length && theirs.length >= base.length) {
    return theirs.map((item, i) => (i < base.length ? merge3(base[i], item, mine[i]) : item));
  }
  return theirs;
}
