// The person's own light or dark choice, set before the first paint (app/index.html).
try {
  var theme = localStorage.getItem("shortlist:theme");
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
} catch (e) {}
