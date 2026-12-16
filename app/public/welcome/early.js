// The landing page opens dark; a light or dark choice the person made before
// (the editor's toggle, "shortlist:theme") wins. "js" says page.js will run, so
// the pinned page may be drawn the moving way (page.css).
(function (root) {
  var theme = "dark";
  try {
    var saved = localStorage.getItem("shortlist:theme");
    if (saved === "light" || saved === "dark") theme = saved;
  } catch (e) {}
  root.dataset.theme = theme;
  root.classList.add("js");
})(document.documentElement);
