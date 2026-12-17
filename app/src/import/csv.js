import { LIMITS } from "./limits.js";

// Comma-separated text as LinkedIn writes it: quoted cells, doubled quotes,
// line breaks inside a quoted cell (a job's description has them), a byte-order mark.
export function parseCsv(input) {
  const text = input.replace(/^﻿/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const push = () => {
    row.push(cell.length > LIMITS.csvCell ? cell.slice(0, LIMITS.csvCell) : cell);
    cell = "";
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"' && cell === "") quoted = true;
    else if (ch === ",") push();
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      push();
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
      if (rows.length >= LIMITS.csvRows) return rows;
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    push();
    rows.push(row);
  }
  return rows;
}

// Rows as objects keyed by the header cells (trimmed). `want` lists header
// names that must appear for a row to count as the header (some exports start
// with a note before it).
export function tableFromCsv(input, want = []) {
  const rows = parseCsv(input);
  const at = want.length ? rows.findIndex((r) => want.every((w) => r.some((c) => c.trim().toLowerCase() === w.toLowerCase()))) : 0;
  if (at < 0 || !rows[at]) return [];
  const head = rows[at].map((c) => c.trim());
  return rows.slice(at + 1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? "").trim()])));
}
