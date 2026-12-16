// Printing before the page's fonts have arrived prints the fallback font and moves the line
// breaks. Wait for them, but never longer than `ms`: a font that will not load must not stop a save.
export function fontsReady(ms = 3000, doc = document) {
  if (!doc.fonts?.ready) return Promise.resolve();
  return Promise.race([doc.fonts.ready.then(() => undefined, () => undefined), new Promise((resolve) => setTimeout(resolve, ms))]);
}
