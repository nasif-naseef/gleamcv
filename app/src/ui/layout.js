// When the editor uses the phone layout (the panel is a sheet, the section bar
// is at the top, the tools are in a menu): a narrow window, a tablet held
// upright, or a screen too short to hold the panel and the section bar side by
// side (a phone on its side). The CSS repeats these numbers in its media
// queries (shell.css, toast.css, controls.css); change them together.
export const SHEET_QUERY = "(max-width: 1000px), (max-height: 500px)";
export const WIDE_QUERY = "(min-width: 1001px) and (min-height: 501px)";
