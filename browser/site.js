// The built site, served the way Cloudflare Pages serves it, on the real host name.
// Chrome is told to resolve gleamcv.pages.dev to this one local HTTPS server, so the first
// visit, the service worker and the privacy page behave as they do live, with no network.
// Any request to another host fails the test that made it (see watch() in harness.js).
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:https";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
export const HOST = "gleamcv.pages.dev";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".webp": "image/webp", ".woff2": "font/woff2", ".jpg": "image/jpeg", ".txt": "text/plain", ".xml": "application/xml" };

// Reads app/public/_headers so the browser sees the live security policy (no inline scripts).
function policy() {
  const text = readFileSync(join(ROOT, "app/public/_headers"), "utf8");
  const headers = {};
  for (const line of text.split("\n")) {
    const m = /^\s+([A-Za-z-]+): (.+)$/.exec(line);
    if (m) headers[m[1]] = m[2];
  }
  return headers;
}

export async function serveBuild({ dir = join(ROOT, "build") } = {}) {
  if (!existsSync(join(dir, "index.html"))) throw new Error("build/ is missing: run npm run build first.");
  const headers = policy();
  const requests = [];
  let down = false; // true: the server answers nothing, like a lost connection
  const handler = (req, res) => {
    const url = new URL(req.url, `https://${HOST}`);
    let path = decodeURIComponent(url.pathname);
    requests.push(path);
    if (down) return req.socket.destroy();
    // The live-session server is a separate Worker the real home passes /api to; here it says it is off.
    if (path.startsWith("/api/")) {
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      return res.end('{"live":false}');
    }
    let file = join(dir, path);
    // Pages: /x.html goes to /x, /dir goes to /dir/, /x serves x.html.
    if (path.endsWith(".html")) {
      const to = path.endsWith("/index.html") ? path.slice(0, -"index.html".length) : path.slice(0, -".html".length);
      res.writeHead(308, { location: to + url.search });
      return res.end();
    }
    if (existsSync(file) && statSync(file).isDirectory() && !path.endsWith("/")) {
      res.writeHead(308, { location: `${path}/${url.search}` });
      return res.end();
    }
    if (!existsSync(file) && existsSync(`${file}.html`)) file = `${file}.html`;
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    const found = existsSync(file);
    const body = found ? readFileSync(file) : existsSync(join(dir, "404.html")) ? readFileSync(join(dir, "404.html")) : "not found";
    res.writeHead(found ? 200 : 404, { ...headers, "content-type": found ? TYPES[extname(file)] ?? "application/octet-stream" : "text/html", "cache-control": "no-cache" });
    res.end(body);
  };
  const tmp = mkdtempSync(join(tmpdir(), "gcv-"));
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", join(tmp, "k.pem"), "-out", join(tmp, "c.pem"), "-days", "2", "-subj", `/CN=${HOST}`], { stdio: "ignore" });
  const server = createServer({ key: readFileSync(join(tmp, "k.pem")), cert: readFileSync(join(tmp, "c.pem")) }, handler);
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  return {
    port: server.address().port,
    origin: `https://${HOST}`,
    requests,
    setDown: (value) => (down = value),
    close: async () => {
      server.closeAllConnections?.();
      await new Promise((ok) => server.close(ok));
      rmSync(tmp, { recursive: true, force: true });
    },
  };
}
