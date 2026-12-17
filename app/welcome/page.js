// The landing page's one script. Without it the page is plain text and links:
// the page sits flat, nothing moves and every link works.
//
// With it: the moving window light behind the page (the editor's room), the
// sample page that tips up as you scroll, the question that really edits it,
// the colour tray, and the row of templates in the visitor's colour.
import { createRoom } from "../src/ui/room/flow.js";
// The same key as the editor (app/src/ui/theme.js; not imported, it pulls in React).
const THEME_KEY = "shortlist:theme";

const $ = (selector, root = document) => root.querySelector(selector);
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)");

// ---- light or dark ----
$("#theme")?.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Storage blocked: the choice lasts for this visit.
  }
  $('meta[name="theme-color"]')?.setAttribute("content", next === "dark" ? "#14181c" : "#dfe7ec");
});

// ---- the room: starts once the page is usable ----
let room = null;
const startRoom = () => {
  room = createRoom($("#room"), { pace: 1 });
};
const whenUsable = () => (window.requestIdleCallback ? requestIdleCallback(startRoom, { timeout: 2000 }) : setTimeout(startRoom, 300));
document.readyState === "complete" ? whenUsable() : addEventListener("load", whenUsable, { once: true });

// ---- colours: [name, hue, chroma] ----
const HUES = [["Lake", 232, 0.115], ["Pine", 165, 0.085], ["Ember", 42, 0.12], ["Rosewood", 12, 0.12], ["Graphite", 255, 0.018]];
const hues = $(".hues");
if (hues) {
  hues.innerHTML = HUES.map(
    ([name, h, c], i) => `<button type="button" data-i="${i}" aria-label="${name}" aria-pressed="${i === 0}"><i style="--q:${h};--k:${Math.max(c, 0.02) * 1.1}"></i></button>`
  ).join("");
  hues.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-i]");
    if (!button) return;
    const [, h, c] = HUES[+button.dataset.i];
    root.style.setProperty("--h", h);
    root.style.setProperty("--c", c);
    hues.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    retint(h, c);
  });
}

// ---- the question really edits the page ----
const answer = $("#answer");
const line = $("#live-line");
let typed = false;
if (answer && line) {
  const show = (text, flash) => {
    line.textContent = text;
    if (flash) {
      line.classList.remove("hit");
      void line.offsetWidth;
      line.classList.add("hit");
    }
  };
  answer.addEventListener("input", () => {
    typed = true;
    show(answer.value.trim(), !calm.matches);
    room?.still(1700);
  });
  // Until someone types, the sample line is typed out once, by itself.
  const sample = answer.value;
  if (!calm.matches && root.classList.contains("js")) {
    answer.value = "";
    show("", false);
    let i = 0;
    const step = () => {
      if (typed) return;
      answer.value = sample.slice(0, ++i);
      show(answer.value, false);
      if (i < sample.length) setTimeout(step, 34 + Math.random() * 52);
    };
    setTimeout(step, 900);
    // Someone who takes over mid-sentence starts from an empty box, not the half-typed sample.
    const takeOver = () => {
      if (typed) return;
      typed = true;
      if (i < sample.length) {
        answer.value = "";
        show("", false);
      }
    };
    for (const type of ["pointerdown", "focus", "keydown"]) answer.addEventListener(type, takeOver, { once: true });
  }
}

// ---- the page tips up as you scroll ----
const act = $(".act");
const lay = $(".lay");
const say = $(".say");
const float = $(".float");
const tray = $(".tray");
const cue = $(".cue");
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => 1 - (1 - t) ** 3;
const clamp = (x) => Math.max(0, Math.min(1, x));
let queued = false;
function frame() {
  queued = false;
  if (!act || !lay || !root.classList.contains("js")) return;
  const W = innerWidth;
  const H = innerHeight;
  const phone = W <= 820;
  const raw = clamp(scrollY / (act.offsetHeight - H));
  const p = calm.matches ? (raw > 0.4 ? 1 : 0) : ease(clamp(raw / 0.72));
  const s0 = phone ? 0.62 : Math.min(0.98, W / 1500);
  const s1 = phone ? (W - 36) / 816 : Math.min(0.8, (H - 40) / 1056);
  lay.style.transform = `translate3d(${mix(phone ? 70 : W * 0.235, phone ? 0 : W * 0.14, p)}px,${mix(phone ? H * 0.47 : H * 0.21, phone ? -H * 0.1 : 26, p)}px,${mix(-60, 0, p)}px) rotateX(${mix(50, 0, p)}deg) rotateZ(${mix(-27, 0, p)}deg) scale(${mix(s0, s1, p)})`;
  const o = clamp(1 - raw * 3.2);
  say.style.opacity = o;
  say.style.transform = `translateY(${-raw * 160}px)`;
  say.style.visibility = o ? "" : "hidden";
  const q = clamp((raw - 0.5) / 0.28);
  cue.style.opacity = q;
  cue.style.transform = `translateY(${(1 - q) * 26}px)`;
  // The start positions are CSS (page.css, from --W and --H); this only keeps them current and moves them.
  root.style.setProperty("--W", W);
  root.style.setProperty("--H", H);
  float.style.transform = phone ? `translateY(${-p * H * 0.16}px)` : `translate(${-p * W * 0.055}px,${-p * H * 0.1}px)`;
  // On a phone the next heading comes up where the box was, so the box is gone before it starts (raw 0.5).
  const fade = phone ? clamp((0.5 - raw) / 0.14) : 1;
  float.style.opacity = fade;
  float.style.visibility = fade ? "" : "hidden";
  tray.style.opacity = fade;
  tray.style.visibility = fade ? "" : "hidden";
  tray.style.transform = `translate(${phone ? 0 : -p * 20}px,${phone ? 0 : -p * 10}px)`;
}
const queue = () => {
  if (!queued) {
    queued = true;
    requestAnimationFrame(frame);
  }
};
addEventListener("scroll", queue, { passive: true });
addEventListener("resize", queue);
frame();

// ---- the template row, in the visitor's colour ----
// The pictures are drawn in one blue (data-base on the row); the visitor's
// colour is that picture turned round the colour wheel, which leaves the
// black text and white paper alone.
const row = $("#row");
function rgbOf(css) {
  const probe = document.createElement("i");
  probe.style.color = css;
  document.body.append(probe);
  const [r, g, b] = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number);
  probe.remove();
  return [r, g, b];
}
function hslOf([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const l = (max + min) / 2;
  return { h: (h * 60 + 360) % 360, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0 };
}
function retint(h, c) {
  if (!row?.dataset.base) return;
  const base = hslOf(rgbOf(row.dataset.base));
  const target = hslOf(rgbOf(`oklch(0.5 ${c * 1.4} ${h})`));
  const turn = Math.round(target.h - base.h);
  const sat = Math.max(0.05, Math.min(1.3, target.s / (base.s || 1)));
  row.style.setProperty("--tint", `hue-rotate(${turn}deg) saturate(${sat.toFixed(2)})`);
}
if (row && root.classList.contains("js")) {
  const figures = [...row.children];
  const track = document.createElement("div");
  track.className = "track";
  figures.forEach((f) => track.append(f));
  // The second copy is the loop; screen readers and the keyboard skip it.
  figures.forEach((f) => {
    const copy = f.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    copy.querySelectorAll("a,button").forEach((a) => a.setAttribute("tabindex", "-1"));
    track.append(copy);
  });
  row.append(track);
  // With reduced motion the row stands still and scrolls by hand, so the keyboard must be able to reach it.
  const reach = () => (calm.matches ? row.setAttribute("tabindex", "0") : row.removeAttribute("tabindex"));
  reach();
  calm.addEventListener("change", reach);
  retint(232, 0.115);
}
