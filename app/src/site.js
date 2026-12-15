// The Shortlist website. The same app also runs on this computer (the engine's
// `open` and `open_editor`), where the top bar links back to it.
export const SITE_URL = "https://nasif-naseef.github.io/shortlist-resume/";

export const awayFromSite = (location) => location.origin !== new URL(SITE_URL).origin;
