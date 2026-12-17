// The person's own light or dark choice, set before the first paint (app/index.html).
try {
  var theme = localStorage.getItem("shortlist:theme");
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
} catch (e) {}

// A file of the editor did not arrive (the network switched while it loaded, or a new version
// replaced it). Without this the page would stay blank. It loads again by itself once, then says
// so with a button. App.jsx sends "gleamcv:not-loaded" for the files it asks for itself.
(function () {
  var KEY = "gleamcv:loaded-again";
  var shown = false;
  function notLoaded() {
    var root = document.getElementById("root");
    if (!root || root.childElementCount || shown) return; // another page, or something is showing
    var before = true; // no storage: never reload by itself, it could go on forever
    try {
      before = Date.now() - Number(sessionStorage.getItem(KEY) || 0) < 60000;
      if (!before) sessionStorage.setItem(KEY, String(Date.now()));
    } catch (e) {}
    if (!before && navigator.onLine !== false) return location.reload();
    shown = true;
    var box = document.createElement("div");
    box.setAttribute("role", "alert");
    box.style.cssText = "max-width:26rem;margin:20vh auto 0;padding:0 1.5rem;font:1.125rem/1.5 system-ui,sans-serif;color:CanvasText";
    var text = document.createElement("p");
    text.textContent = "GleamCV did not load completely. Check your connection, then load it again. Anything you saved is still in this browser.";
    var button = document.createElement("button");
    button.type = "button";
    button.textContent = "Load again";
    button.style.cssText = "font:inherit;padding:.6rem 1.2rem;min-height:44px;cursor:pointer";
    button.onclick = function () { location.reload(); };
    box.append(text, button);
    document.body.append(box);
  }
  addEventListener("error", function (e) {
    if (e.target && e.target.tagName === "SCRIPT" && e.target.type === "module") notLoaded();
  }, true);
  addEventListener("gleamcv:not-loaded", notLoaded);
})();
