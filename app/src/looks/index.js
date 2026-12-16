// Every new template, in gallery order. Records are plain data (record.js);
// the CSS they switch on is in parts.css, imported by the page.
import first from "./first";
import safe from "./safe";
import middle from "./middle";
import daring from "./daring";
import { TIERS } from "./parts";

export const LOOKS = [...first, ...safe, ...middle, ...daring];
export const LOOK_IDS = LOOKS.map((l) => l.id);
export const LOOKS_BY_ID = Object.fromEntries(LOOKS.map((l) => [l.id, l]));
export const looksOfTier = (tier) => LOOKS.filter((l) => l.tier === tier);
export { TIERS };
