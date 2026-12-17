// The theme a tool gives a resume to draw it with template `look`'s colour pair and font pair number `at`
// (0 to 2; the first is the template's own default). A person's changes to a template are kept in
// theme.styles[id] over the template's look (resume/styles.js restyle), so that is where they go:
// theme.primary and theme.fontFamily alone are put back to the template's look when the page is drawn.
export function lookTheme(theme, look, at = 0) {
  const [primary, secondary] = look.colours[Math.min(at, look.colours.length - 1)];
  const fontFamily = look.pairs[Math.min(at, look.pairs.length - 1)][1];
  return { ...theme, template: look.id, styles: { ...theme.styles, [look.id]: { primary, secondary, fontFamily } } };
}
