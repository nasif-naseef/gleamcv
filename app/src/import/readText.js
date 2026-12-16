import { LIMITS } from "./limits.js";
import { problems } from "./errors.js";

// Plain text, from a .txt file or from the box where it is pasted. Each non-empty line is a line of the
// page; a bullet mark starts a bullet; two spaces or a tab inside a line split it into parts, which is how a
// date at the end of a job line is kept apart from the title. A blank line before a line is a gap, which
// is how the next job or school is told from the last one's bullets.
const BULLET = /^[-*•·▪‣◦–]\s+/;
const SPLIT = /\t+| {2,}/;

export function readText(text) {
  const raw = String(text ?? "").replace(/^﻿/, "");
  if (raw.length > LIMITS.chars) throw problems.tooComplex();
  const found = [];
  let blank = true;
  for (const line of raw.split(/\r\n|\r|\n/)) {
    const trimmed = line.trim();
    if (!trimmed) {
      blank = true;
      continue;
    }
    const bullet = BULLET.test(trimmed);
    const body = bullet ? trimmed.replace(BULLET, "") : trimmed;
    const parts = body.split(SPLIT).map((p) => p.trim()).filter(Boolean);
    found.push({
      text: parts.join(" "),
      parts,
      page: 1,
      col: 0,
      x: 0,
      x2: 0,
      y: found.length * 14,
      size: 11,
      bullet,
      style: null,
      bold: false,
      right: 0,
      logical: true,
      gap: blank ? 3 : 1,
    });
    blank = false;
    if (found.length > LIMITS.lines) throw problems.tooComplex();
  }
  if (!found.length) throw problems.empty();
  return { kind: "text", pages: 1, lines: found, links: [] };
}
