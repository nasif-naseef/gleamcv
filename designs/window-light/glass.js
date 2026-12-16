// Shared by both prototype pages: springs, pointer light, the lens filter, the sheet.
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const saved = new URLSearchParams(location.search);
root.dataset.theme = saved.get("theme") ?? (document.title.includes("landing") ? "dark" : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
// A critically damped spring that can be re-aimed mid-flight and keeps its speed.
function spring(get, { response = 0.38, damping = 1 } = {}) {
  let x = null, v = 0, to = 0, raf = 0, last = 0;
  const step = (t) => {
    const w = (2 * Math.PI) / response; let dt = Math.min((t - last) / 1000, 0.032); last = t;
    for (let i = 0; i < 4; i++) { const h = dt / 4; v += (-w * w * (x - to) - 2 * damping * w * v) * h; x += v * h; }
    if (Math.abs(x - to) < 0.05 && Math.abs(v) < 0.5) { x = to; v = 0; raf = 0; get(x, 0); return; }
    get(x, v); raf = requestAnimationFrame(step);
  };
  return { to(n, vel) { to = n; if (vel != null) v = vel; if (x == null || calm) { x = n; v = 0; return get(x, 0); } if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } }, set(n) { cancelAnimationFrame(raf); raf = 0; x = n; to = n; v = 0; get(n, 0); }, get value() { return x; } };
}
if (!calm) { const sx = spring((v) => root.style.setProperty("--px", v / 100), { response: 0.9 }), sy = spring((v) => root.style.setProperty("--py", v / 100), { response: 0.9 }); sx.set(0); sy.set(0);
  addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; sx.to((e.clientX / innerWidth - 0.5) * 200); sy.to((e.clientY / innerHeight - 0.5) * 200); }, { passive: true }); }
// Bends what is behind an element near its rim, as thick glass does. Chromium draws
// it; other browsers keep the plain blur from the stylesheet.
let lensN = 0;
function lens(el, { rim = 18, depth = 34, blur = 3 } = {}) {
  if (!/Chrome\//.test(navigator.userAgent)) return;
  const id = "lens" + lensN++; const host = document.body.appendChild(document.createElement("div")); host.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  const draw = () => { const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight); if (!w || !h) return; const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, h / 2, w / 2);
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const cx = Math.max(r, Math.min(w - r, x + 0.5)), cy = Math.max(r, Math.min(h - r, y + 0.5)); let dx = x + 0.5 - cx, dy = y + 0.5 - cy; const d = Math.hypot(dx, dy); let edge, nx = 0, ny = 0;
      if (d > 0.01) { edge = r - d; nx = dx / d; ny = dy / d; } else { const e = [x, w - x, y, h - y], m = Math.min(...e), i = e.indexOf(m); edge = m; nx = i === 0 ? -1 : i === 1 ? 1 : 0; ny = i === 2 ? -1 : i === 3 ? 1 : 0; }
      const t = Math.max(0, 1 - Math.max(0, edge) / rim), k = t * t * t, i = (y * w + x) * 4; im.data[i] = 128 - nx * k * 127; im.data[i + 1] = 128 - ny * k * 127; im.data[i + 2] = 128; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0);
    host.innerHTML = `<svg width="0" height="0"><filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="b"/><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="m"/><feDisplacementMap in="b" in2="m" scale="${depth}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
    el.style.setProperty("--lens", `url(#${id})`); };
  new ResizeObserver(draw).observe(el); draw();
}
const svg = (d, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = { check: svg('<path d="M5 12.500 10 17.500 19 7.500"/>', 17), save: svg('<path d="M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14"/>', 19), next: svg('<path d="M5 12h14M13.500 6.500 19 12l-5.500 5.500"/>', 19), down: svg('<path d="m7 10 5 5 5-5"/>', 18), plus: svg('<path d="M12 5.500v13M5.500 12h13"/>', 18), sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 3v1.500M12 19.500V21M3 12h1.500M19.500 12H21M5.600 5.600l1.100 1.100M17.300 17.300l1.100 1.100M5.600 18.400l1.100-1.100M17.300 6.700l1.100-1.100"/>'), x: svg('<path d="m7 7 10 10M17 7 7 17"/>', 15) };
const MARK = `<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="8" fill="var(--acc)"/><path d="M8 9.500h12M8 14h8M8 18.500h10" stroke="var(--accT)" stroke-width="2.200" stroke-linecap="round"/></svg>`;
const R = { name: "Maya Okafor", role: "Product Manager", sum: "Product manager with seven years of product work in B2B payments. I turn messy customer problems into small, shippable bets, and I measure what they changed.", contact: ["maya.okafor@example.com", "+44 20 7946 0000", "London, UK"],
  jobs: [{ t: "Senior Product Manager", c: "Ledgerline", a: "Apr 2022", b: "Present", d: "Own invoicing for 4,000 business customers across a team of eight engineers and two designers.\nCut failed payments by 31% by launching smart retries and card-updater, worth £1.2M a year.\nReplaced a quarterly roadmap with six-week bets reviewed against usage data." }, { t: "Product Manager", c: "Tillpoint", a: "Jun 2019", b: "Mar 2022", d: "Launched self-serve onboarding; sign-up to first payment fell from 9 days to 2.\nRan 40+ customer interviews a quarter and fed them into a shared insight library." }, { t: "Business Analyst", c: "Northbank", a: "Sep 2017", b: "May 2019", d: "Built the reporting that moved the payments team off spreadsheets." }],
  skills: ["Product discovery", "Roadmapping", "SQL", "Experiment design", "Payments", "Stakeholder management"], edu: { t: "BSc Economics", c: "University of Leeds", a: "2014", b: "2017", d: "First-class honours" }, awards: ["Ledgerline Product Award 2023 for the retries launch"] };
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const jobHTML = (j) => `<div class="job"><div class="jr"><b>${esc(j.t)}</b><span>${esc(j.a)} – ${esc(j.b)}</span></div><div class="co">${esc(j.c)}</div><ul>${j.d.split("\n").filter(Boolean).map((l) => `<li><span>${esc(l)}</span></li>`).join("")}</ul></div>`;
const sheetHTML = () => `<header data-s="about"><h2>${esc(R.name)}</h2><p class="role">${esc(R.role)}</p><p class="sum">${esc(R.sum)}</p><p class="ct">${R.contact.map((c) => `<span>${c}</span>`).join("")}</p></header><section data-s="work"><h3>Experience</h3><div>${R.jobs.map(jobHTML).join("")}</div></section><section data-s="skills"><h3>Skills</h3><div class="sk">${R.skills.map((s) => `<span>${esc(s)}</span>`).join("")}</div></section><section data-s="edu"><h3>Education</h3><div>${jobHTML(R.edu)}</div></section><section data-s="more"><h3>Achievements</h3><ul>${R.awards.map((s) => `<li><span>${esc(s)}</span></li>`).join("")}</ul></section>`;
const HUES = [["Lake", 232, 0.115], ["Pine", 165, 0.085], ["Ember", 42, 0.12], ["Rosewood", 12, 0.12], ["Graphite", 255, 0.018]];
function setHue(h, c) { root.style.setProperty("--h", h); root.style.setProperty("--c", c); $$("[data-hue]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.hue === h))); }
document.addEventListener("click", (e) => { const b = e.target.closest("[data-hue]"); if (b) setHue(+b.dataset.hue, +b.dataset.c); if (e.target.closest("[data-toggle-theme]")) { const go = () => (root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark"); document.startViewTransition && !calm ? document.startViewTransition(go) : go(); } });
const deskHTML = `<div class="desk" aria-hidden="true"><div class="win">${"<i></i>".repeat(9)}</div></div>`;
