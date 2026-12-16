// The landing page's only script: the phone menu, and the hand change.
// The sticky nav takes the colours of the mode band under it: this sets
// data-hand on <html> and page.css crossfades the nav. Without this script
// the nav stays paper and ink, and on phones the links wrap under the bar.

const root = document.documentElement;
const nav = document.getElementById("nav");
const toggle = nav?.querySelector(".nav__toggle");
const menu = document.getElementById("nav-menu");

// ---- Phone menu ----------------------------------------------------------

if (nav && toggle && menu) {
  const setOpen = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    nav.toggleAttribute("data-open", open);
  };

  toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.hasAttribute("data-open")) {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (nav.hasAttribute("data-open") && !nav.contains(event.target)) setOpen(false);
  });
  window.matchMedia("(min-width: 1024px)").addEventListener("change", () => setOpen(false));
}

// ---- The hand change -----------------------------------------------------

const bands = [...document.querySelectorAll(".band[data-hand]")];
const themeColor = document.querySelector('meta[name="theme-color"]');
const grounds = { student: "#cdd6c6", professional: "#ffffff", developer: "#0b0b0b" };
const under = new Set();

const apply = () => {
  const band = bands.filter((b) => under.has(b)).at(-1);
  const hand = band?.dataset.hand;
  if (hand) root.dataset.hand = hand;
  else delete root.dataset.hand;
  themeColor?.setAttribute("content", grounds[hand] ?? "#ffffff");
};

let observer;

// Watch a one-pixel line across the middle of the nav: the band crossing it
// is the band under the nav.
const watch = () => {
  observer?.disconnect();
  under.clear();
  const line = Math.round((nav?.offsetHeight ?? 64) / 2);
  const below = Math.max(0, window.innerHeight - line - 1);
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) under.add(entry.target);
        else under.delete(entry.target);
      }
      apply();
    },
    { rootMargin: `-${line}px 0px -${below}px 0px` },
  );
  for (const band of bands) observer.observe(band);
};

if (nav && bands.length && "IntersectionObserver" in window) {
  watch();
  let timer;
  window.addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(watch, 150);
  });
}
