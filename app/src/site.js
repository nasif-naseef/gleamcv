// The GleamCV website. The Cloudflare Pages address (EDITOR_URL) is its one
// home: the landing page (SITE_URL), the editor, the web-chat MCP server and
// live sessions (its /mcp, /api and /.well-known paths run the Worker, see
// pages/). The two addresses GleamCV had before (OLD_HOMES) only forward to it
// and carry saved resumes along (move.js, app/forward/). The same app also runs
// on this computer (the engine's `open` and `open_editor`), where the top bar
// links back to the website.
export const EDITOR_URL = "https://gleamcv.pages.dev/";
export const SITE_URL = `${EDITOR_URL}welcome/`;

// The addresses people used before, each with the folder it serves from. They
// keep the old name of the project: they are the addresses people bookmarked
// and shared, not the product's name.
//   GitHub Pages (0.1.x): saved resumes live in this origin's browser storage.
//   The Worker's own address (the first home after GitHub Pages): same.
export const OLD_HOMES = [
  { origin: "https://nasif-naseef.github.io", path: "/shortlist-resume/" },
  { origin: "https://shortlist-resume-mcp.shortlist-resume.workers.dev", path: "/" },
];
export const LANDING_ORIGIN = OLD_HOMES[0].origin;
export const LANDING_PATH = OLD_HOMES[0].path;

// True on this computer's copy, where the top bar offers the website.
export const awayFromSite = (location) =>
  location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
