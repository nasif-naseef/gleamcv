import known from "./known.js";
import styled from "./styled.js";
import loud from "./loud.js";

// The recognisers that find where a part starts, newest and most particular first. Each one's
// isPart(lines, i, { seen, bodySize }) looks at line i (and its neighbours) and answers
//   { id, langs }   a part we know (langs may be empty), or
//   { custom: true } a part of the person's own, named by the line, or
//   null            not a heading as far as this recogniser can tell.
// The first answer wins. A new source or language goes on top as its own module: see ../README.md.
export const STACK = [known, styled, loud];

// Marks each line that starts a part: `h` for a part we know, `custom` for one of the person's own.
// seen: the columns where a part we know has started, which the generic recognisers ask for.
export function recognise(lines, { bodySize }, stack = STACK) {
  const seen = new Set();
  lines.forEach((l, i) => {
    l.h = null;
    if (l.bullet || l.parts.length !== 1 || l.text.length > 60) return;
    for (const r of stack) {
      const found = r.isPart(lines, i, { seen, bodySize });
      if (!found) continue;
      if (found.custom) l.custom = true;
      else {
        l.h = found;
        seen.add(l.col);
      }
      return;
    }
  });
}
