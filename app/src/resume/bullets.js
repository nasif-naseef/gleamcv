// A description is one bullet per line. People type the marker themselves ("-", "*" or a dot);
// it is dropped, but a minus sign that belongs to the text ("-30% load time") stays.
// Lines pasted from Word bring their own marker too: a dot, dash or square glyph, or "1." and "2)".
const MARK = /^\s*(?:[•·▪◦‣]\s*|[–—]\s+|[-*](?:\s+|$)|\d{1,2}[.)]\s+)/;

export const stripBullet = (line) => String(line).replace(MARK, "").trim();

export const bulletLines = (desc) => String(desc ?? "").split("\n").map(stripBullet).filter(Boolean);
