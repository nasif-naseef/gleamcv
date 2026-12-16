// The landing page's only script: the phone menu, the hand change, the scroll
// reveals and the Copy buttons.
// The sticky nav takes the colours of the mode band under it: this sets
// data-hand on <html> and page.css crossfades the nav. Without this script
// the nav stays paper and ink, on phones the links wrap under the bar, nothing
// is hidden for a reveal and the Copy buttons stay hidden.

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
  window.matchMedia("(min-width: 1180px)").addEventListener("change", () => setOpen(false));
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

// ---- Scroll reveals ------------------------------------------------------
// Each [data-reveal] container gets .is-in once, when it comes into view, and
// page.css plays its entrance. "reveal-on" tells the safety timer in <head>
// that the observer reported; without it, everything shows 3 s after load.

const reveals = [...document.querySelectorAll("[data-reveal]")];

if (!("IntersectionObserver" in window)) {
  root.classList.add("reveal-all");
} else if (reveals.length && !root.classList.contains("reveal-all")) {
  // The chat waits until it is well inside the screen, so its first message
  // isn't spent at the bottom edge.
  const margins = { chat: "0px 0px -30% 0px" };
  const observers = new Map();
  const observerFor = (margin) => {
    if (!observers.has(margin)) {
      const io = new IntersectionObserver(
        (entries) => {
          root.classList.add("reveal-on");
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        },
        { rootMargin: margin },
      );
      observers.set(margin, io);
    }
    return observers.get(margin);
  };
  for (const el of reveals) observerFor(margins[el.dataset.reveal] ?? "0px 0px -12% 0px").observe(el);
}

// ---- Copy buttons --------------------------------------------------------
// Copies the command beside it; the button reads "Copied" for 1.5 s.

const status = document.getElementById("copy-status");

if (navigator.clipboard?.writeText) {
  for (const button of document.querySelectorAll("button[data-copy]")) {
    const code = document.getElementById(button.dataset.copy);
    const word = button.querySelector(".copy__word");
    if (!code || !word) continue;
    let timer;
    button.hidden = false;
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.textContent.trim());
      } catch {
        return;
      }
      button.dataset.copied = "";
      word.textContent = "Copied";
      if (status) status.textContent = "Copied to the clipboard.";
      clearTimeout(timer);
      timer = setTimeout(() => {
        delete button.dataset.copied;
        word.textContent = "Copy";
        if (status) status.textContent = "";
      }, 1500);
    });
  }
}

// ---- The editor link on GitHub Pages ---------------------------------------
// On GitHub Pages, "Open the editor" goes to the editor's own address, unless
// resumes saved here still need moving (the same test as hasResumesHere in
// app/src/move.js): then the editor here offers to move them.
(function () {
  const links = document.querySelectorAll('a[href="../"]');
  links.forEach((a) => {
    a.href = "../?start"; // a first visit to the editor's root comes back here
  });
  if (location.origin !== "https://nasif-naseef.github.io") return;
  var waiting = false;
  try {
    var s = localStorage;
    waiting = !s.getItem("shortlist:moved") && (s.getItem("resumes:index") !== null || s.getItem("resume:v2") !== null);
  } catch (e) {}
  if (waiting) return;
  links.forEach((a) => {
    a.href = "https://shortlist-resume-mcp.shortlist-resume.workers.dev/?start";
  });
})();
