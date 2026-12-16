// "js": page.js will run, so the scroll reveals may start hidden (page.css).
// Safety: if the reveal observer has not reported 3 s after load, show
// everything; browsers driven by automation (screenshots) skip the reveals.
(function (root) {
  root.classList.add("js");
  if (navigator.webdriver) root.classList.add("reveal-all");
  addEventListener("load", function () {
    setTimeout(function () {
      if (!root.classList.contains("reveal-on")) root.classList.add("reveal-all");
    }, 3000);
  });
  addEventListener("beforeprint", function () { root.classList.add("reveal-all"); });
})(document.documentElement);
