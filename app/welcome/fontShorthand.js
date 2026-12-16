// Build check for the landing pages (see vite.config.js).
// The CSS minifier merges `font-stretch: 100%` into a `font:` shorthand and writes
// `font:100% 17px/1.6 ...`. A percentage can't lead that shorthand, so browsers drop the
// whole rule and the page falls back to Times New Roman (this shipped once on the
// privacy page). Keep the shorthand out of those pages, or use font-family and font-size.
export const brokenFontShorthand = (css) => /font:\s*\d*\.?\d+%/.test(css);
