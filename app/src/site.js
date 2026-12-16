// The Shortlist website. GitHub Pages (SITE_URL) is the landing page and the
// address people share; the editor runs on Cloudflare (EDITOR_URL), beside the
// web-chat MCP server and live sessions (see move.js). The same app also runs
// on this computer (the engine's `open` and `open_editor`), where the top bar
// links back to the website.
export const SITE_URL = "https://nasif-naseef.github.io/shortlist-resume/";
export const LANDING_ORIGIN = "https://nasif-naseef.github.io";
export const EDITOR_URL = "https://shortlist-resume-mcp.shortlist-resume.workers.dev/";

// True on this computer's copy, where the top bar offers the website.
export const awayFromSite = (location) =>
  location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
