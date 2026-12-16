// The GleamCV website. The Cloudflare address (EDITOR_URL) is its one home:
// the landing page (SITE_URL), the editor, the web-chat MCP server and live
// sessions. GitHub Pages (LANDING_ORIGIN) only forwards to it, and carries
// saved resumes along (move.js, app/forward/). The same app also runs on this
// computer (the engine's `open` and `open_editor`), where the top bar links
// back to the website.
export const EDITOR_URL = "https://shortlist-resume-mcp.shortlist-resume.workers.dev/";
export const SITE_URL = `${EDITOR_URL}welcome/`;
export const LANDING_ORIGIN = "https://nasif-naseef.github.io";
// The folder that address serves from. It keeps the old name of the project:
// it is the address people bookmarked and shared, not the product's name.
export const LANDING_PATH = "/shortlist-resume/";

// True on this computer's copy, where the top bar offers the website.
export const awayFromSite = (location) =>
  location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
