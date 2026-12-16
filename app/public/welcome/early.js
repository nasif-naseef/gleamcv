// The landing page opens dark; a light or dark choice the person made before
// (the editor's toggle, "shortlist:theme") wins. "js" says page.js will run, so
// the pinned page may be drawn the moving way (page.css).
// If page.js never arrives, that page still sits where it starts, with the text in front.
(function (root) {
  var theme = "dark";
  try {
    var saved = localStorage.getItem("shortlist:theme");
    if (saved === "light" || saved === "dark") theme = saved;
  } catch (e) {}
  root.dataset.theme = theme;
  // The size of the window, so the pinned page, the question and the colour tray
  // are placed by CSS from the first paint (page.css) and never jump when page.js runs.
  root.style.setProperty("--W", innerWidth);
  root.style.setProperty("--H", innerHeight);
  root.classList.add("js");
})(document.documentElement);
