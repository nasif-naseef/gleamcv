// The QR code of a share link, in GleamCV's look: the code itself as an SVG, and a card to send or print.
// Loaded only when someone opens Share, so the editor does not carry it.
//
// The code holds a shorter spelling of the link (`#q=`, resume/share.js), so its squares are few and large.
import QRCode from "qrcode";
import { deflateSync } from "fflate";
import { qrLink } from "../../resume/share";

// The brand's own colours (app/public/favicon.svg), fixed: the card leaves the app, so it does not follow the resume's colour.
export const INK = "#062b3d";
const BLUE = "#12526f";
const WHITE = "#ffffff";
const QUIET = 4; // the empty edge a reader needs, in squares
const LEVELS = ["L", "M", "Q", "H"];
// Past this many squares a side, some phones struggle with a small print.
export const DENSE = 100;

// The squares of the code. Takes the strongest error correction that does not make the code any denser.
export async function qrCode(link) {
  const { head, digits } = await qrLink(link, deflateSync);
  const data = [{ data: head, mode: "byte" }, { data: digits, mode: "numeric" }];
  let code = QRCode.create(data, { errorCorrectionLevel: "L" });
  for (const errorCorrectionLevel of LEVELS.slice(1)) {
    try {
      const stronger = QRCode.create(data, { errorCorrectionLevel });
      if (stronger.modules.size > code.modules.size) break;
      code = stronger;
    } catch {
      break; // it does not fit at this level
    }
  }
  return code.modules;
}

// The mark in the middle hides about 1.5% of the squares; the weakest level repairs 7%.
const markSquares = (size) => Math.max(7, Math.round(size * 0.125) | 1);

// How far corners are rounded, in squares. These are the most that OpenCV's reader, which many scanner apps use,
// still accepts: corner squares rounded by 0.8 already stopped it on an ordinary resume.
const EYE = 0.6;
const softness = (size) => (size > DENSE ? 0.3 : 0.5);
const round = (x, y, w, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${w - 2 * r}a${r} ${r} 0 0 1-${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1-${r}-${r}v-${w - 2 * r}a${r} ${r} 0 0 1 ${r}-${r}z`;
const eye = (x, y) => `<path fill="${BLUE}" fill-rule="evenodd" d="${round(x, y, 7, EYE)}${round(x + 1, y + 1, 5, EYE * 0.6)}"/><path fill="${INK}" d="${round(x + 2, y + 2, 3, EYE * 0.5)}"/>`;

// The dark squares as outlines: each connected group is one shape with soft corners, so nothing shows a seam when
// the picture is scaled. Walks every edge between dark and light with the dark side on the right.
export function outline(size, dark, soft) {
  const at = (x, y) => x >= 0 && y >= 0 && x < size && y < size && dark(x, y);
  const STEP = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // right, down, left, up
  // Is there an edge leaving this corner in this direction, with dark on its right?
  const edge = (x, y, d) => [at(x, y) && !at(x, y - 1), at(x - 1, y) && !at(x, y), at(x - 1, y - 1) && !at(x - 1, y), at(x, y - 1) && !at(x - 1, y - 1)][d];
  const seen = new Set();
  let path = "";
  for (let y0 = 0; y0 < size; y0++) {
    for (let x0 = 0; x0 < size; x0++) {
      if (!edge(x0, y0, 0) || seen.has(`${x0},${y0},0`)) continue;
      const corners = [];
      let [x, y, d] = [x0, y0, 0];
      do {
        seen.add(`${x},${y},${d}`);
        x += STEP[d][0];
        y += STEP[d][1];
        // Right turn first, so two groups that only touch at a corner stay apart.
        const next = [(d + 1) % 4, d, (d + 3) % 4].find((n) => edge(x, y, n));
        if (next !== d) corners.push([x, y, d, next]);
        d = next;
      } while (x !== x0 || y !== y0 || d !== 0);
      corners.forEach(([cx, cy, from, to], i) => {
        const [a, b] = [STEP[from], STEP[to]];
        path += `${i ? "L" : "M"}${cx - a[0] * soft} ${cy - a[1] * soft}Q${cx} ${cy} ${cx + b[0] * soft} ${cy + b[1] * soft}`;
      });
      path += "z";
    }
  }
  return path;
}

const mark = (x, y, size) =>
  `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="${BLUE}"/><g fill="${WHITE}"><rect x="9" y="12" width="21" height="6" rx="1.8" opacity=".5"/><rect x="18" y="21" width="21" height="6" rx="1.8"/><rect x="9" y="30" width="21" height="6" rx="1.8" opacity=".5"/></g></svg>`;

export function qrSvg({ size, data }) {
  const hole = markSquares(size);
  const from = (size - hole) / 2;
  const corner = (x, y) => (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
  const inHole = (x, y) => x >= from && x < from + hole && y >= from && y < from + hole;
  const d = outline(size, (x, y) => data[y * size + x] && !corner(x, y) && !inHole(x, y), softness(size));
  const all = size + QUIET * 2;
  const at = [[QUIET, QUIET], [QUIET + size - 7, QUIET], [QUIET, QUIET + size - 7]];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${all} ${all}" width="${all * 8}" height="${all * 8}"><rect width="${all}" height="${all}" fill="${WHITE}"/><path transform="translate(${QUIET} ${QUIET})" fill="${INK}" d="${d}"/>${at.map(([x, y]) => eye(x, y)).join("")}${mark(QUIET + from + 1, QUIET + from + 1, hole - 2)}</svg>`;
}

const loaded = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
export const svgUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

// Text on one line that gives way in size, then ends in an ellipsis.
function line(ctx, text, { x, y, width, size, min, weight }) {
  let px = size;
  const font = () => (ctx.font = `${weight} ${px}px "Mona Sans", system-ui, sans-serif`);
  font();
  while (px > min && ctx.measureText(text).width > width) {
    px -= 2;
    font();
  }
  let shown = text;
  while (shown.length > 1 && ctx.measureText(shown).width > width) shown = `${shown.slice(0, -2).trimEnd()}…`;
  ctx.fillText(shown, x, y);
}

// The card, as a PNG: whose resume it is, the code, and what to do with it. Laid out on 1080 by 1400 and drawn
// at twice that, which prints 9 cm wide at 600 dpi and leaves room to give every square whole pixels.
const CARD = { width: 1080, height: 1400 };
const SCALE = 2;
export async function qrCard({ svg, name, role }) {
  const canvas = Object.assign(document.createElement("canvas"), { width: CARD.width * SCALE, height: CARD.height * SCALE });
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");
  ctx.scale(SCALE, SCALE);
  await document.fonts?.load?.('600 70px "Mona Sans"');
  const pad = 80;
  const inner = CARD.width - pad * 2;
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, CARD.width, CARD.height);
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = WHITE;
  const top = role ? 150 : 178;
  line(ctx, name || "My resume", { x: pad, y: top, width: inner, size: 72, min: 34, weight: 600 });
  ctx.fillStyle = "#a9dcf5";
  if (role) line(ctx, role, { x: pad, y: top + 62, width: inner, size: 38, min: 30, weight: 450 });
  // The code on its white tile.
  const y = 262;
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.roundRect(pad, y, inner, inner, 44);
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Every square gets the same whole number of pixels, so the edges stay sharp.
  const code = await loaded(svgUrl(svg));
  const squares = code.width / 8;
  const side = (squares * Math.floor((inner * SCALE) / squares)) / SCALE;
  const at = Math.floor(((inner - side) / 2) * SCALE) / SCALE;
  ctx.drawImage(code, pad + at, y + at, side, side);
  ctx.restore();
  // What to do, and whose it is.
  const foot = y + inner + 112;
  ctx.fillStyle = WHITE;
  line(ctx, "Scan to open my resume", { x: pad, y: foot, width: 560, size: 40, min: 30, weight: 600 });
  ctx.textAlign = "right";
  line(ctx, "GleamCV", { x: CARD.width - pad, y: foot, width: 260, size: 42, min: 30, weight: 640 });
  const left = CARD.width - pad - ctx.measureText("GleamCV").width - 18 - 68;
  ctx.drawImage(await loaded(svgUrl(mark(0, 0, 68).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '))), left, foot - 48, 68, 68);
  return canvas.toDataURL("image/png");
}
