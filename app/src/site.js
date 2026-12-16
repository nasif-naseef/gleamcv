// The Shortlist website. The same app also runs on this computer (the engine's
// `open` and `open_editor`), where the top bar links back to it.
export const SITE_URL = "https://nasif-naseef.github.io/shortlist-resume/";

// True on this computer's copy, where the top bar offers the website. The app is
// on the web at SITE_URL and, with the web-chat MCP server, on Cloudflare.
export const awayFromSite = (location) =>
  location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
