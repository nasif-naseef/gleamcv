import { describe, expect, it, vi } from "vitest";
import { killSwitchSource, precacheManifest, shouldPrecache, workerSource } from "./precache";
import { registerWorker, shouldRegister } from "./register";

const file = (path, content = path) => ({ path, content });

describe("precacheManifest", () => {
  it("lists the pages and assets, not maps, notes, host files or demo media", () => {
    const { urls } = precacheManifest([
      file("index.html"),
      file("welcome/index.html"),
      file("assets/app-abc12345.js"),
      file("assets/app-abc12345.js.map"),
      file("assets/ui/icons/x.svg"),
      file("assets/moments/_demo/photo.jpg"),
      file("welcome/NOTES.md"),
      file("_redirects"),
      file("robots.txt"),
      file("sw.js"),
    ]);
    expect(urls).toEqual(["assets/app-abc12345.js", "assets/ui/icons/x.svg", "./", "welcome/"]);
  });

  it("leaves out the new templates' static faces, which are kept when first used, but not the old fonts", () => {
    expect(shouldPrecache("assets/mona-sans-latin-400-normal-CwTt76Nb.woff2")).toBe(false);
    expect(shouldPrecache("assets/source-serif-4-latin-ext-600-italic-AbC_123-x.woff2")).toBe(false);
    expect(shouldPrecache("assets/source-serif-4-latin-wght-normal-AbC_123.woff2")).toBe(true);
    expect(shouldPrecache("assets/ibm-plex-sans-latin-400-normal-AbC_123.woff2")).toBe(true);
    expect(shouldPrecache("assets/instrument-sans-latin-wght-normal-AbC_123.woff2")).toBe(true);
  });

  it("leaves out the .woff copies of the fonts: every browser with a service worker reads the .woff2 listed first", () => {
    expect(shouldPrecache("assets/ibm-plex-sans-latin-400-normal-AbC_123.woff")).toBe(false);
    expect(shouldPrecache("assets/ibm-plex-sans-latin-400-normal-AbC_123.woff2")).toBe(true);
  });

  it("changes the version when any file's bytes change, and only then", () => {
    const a = precacheManifest([file("index.html", "a"), file("assets/x.js", "1")]);
    const same = precacheManifest([file("assets/x.js", "1"), file("index.html", "a")]);
    const changed = precacheManifest([file("index.html", "a"), file("assets/x.js", "2")]);
    expect(same.version).toBe(a.version);
    expect(changed.version).not.toBe(a.version);
    expect(a.version).toMatch(/^[0-9a-f]{12}$/);
  });

  it("keeps each page under the address it is opened at, not its .html name", () => {
    const { urls } = precacheManifest([file("index.html", "a"), file("welcome/index.html", "b"), file("welcome/privacy.html", "c")]);
    expect(urls).toEqual(["./", "welcome/", "welcome/privacy"]);
  });

  it("names the core: the page and what index.html loads at once", () => {
    const { core, urls } = precacheManifest([
      file("index.html", '<script type="module" src="./assets/app-1.js"></script><link rel="stylesheet" href="./assets/app-1.css"><link rel="icon" href="/favicon.svg">'),
      file("assets/app-1.js"),
      file("assets/app-1.css"),
      file("assets/lazy-2.js"),
      file("favicon.svg"),
    ]);
    expect(core).toEqual(["./", "assets/app-1.js", "assets/app-1.css"]);
    expect(urls).toContain("assets/lazy-2.js");
  });

  it("ignores skipped files when versioning", () => {
    const a = precacheManifest([file("index.html", "a")]);
    const b = precacheManifest([file("index.html", "a"), file("x.js.map", "zzz")]);
    expect(b.version).toBe(a.version);
    expect(shouldPrecache("sw.js")).toBe(false);
  });
});

describe("worker sources", () => {
  it("embeds the version and list, and waits to be asked before taking over", () => {
    const source = workerSource({ version: "abc", urls: ["./", "assets/a.js"] });
    expect(source).toContain('const VERSION = "abc"');
    expect(source).toContain('["./","assets/a.js"]');
    expect(source).toContain("SKIP_WAITING");
    expect(source).not.toMatch(/install[^]*skipWaiting\(\)[^]*activate/);
    expect(() => new Function(source)).not.toThrow();
  });

  it("the kill switch clears caches and unregisters", () => {
    const source = killSwitchSource();
    expect(source).toContain("unregister()");
    expect(source).toContain("caches.delete");
    expect(() => new Function(source)).not.toThrow();
  });
});

describe("worker install", () => {
  // Runs the worker's install step against a fake host and returns what it stored.
  const install = async (urls, fetch, core) => {
    const stored = new Map();
    const deleted = [];
    const cache = {
      put: async (request, response) => void stored.set(request.url, response),
      delete: async () => {},
      addAll: async (requests) => {
        for (const request of requests) stored.set(request.url, await fetch(request));
      },
    };
    const on = {};
    const self = { addEventListener: (type, run) => (on[type] = run), location: new URL("https://x.io/") };
    const Request = function (url) {
      this.url = url;
    };
    new Function("self", "caches", "fetch", "Request", workerSource({ version: "abc", urls, core }))(self, { open: async () => cache, delete: async (name) => void deleted.push(name) }, fetch, Request);
    let done;
    on.install({ waitUntil: (promise) => (done = promise) });
    await done;
    stored.deleted = deleted;
    return stored;
  };

  // Cloudflare answers welcome/privacy.html with a redirect to welcome/privacy,
  // and a browser refuses a redirected response as the answer to a page load.
  it("stores a redirected page as a plain response", async () => {
    const stored = await install(["./", "welcome/privacy.html"], async ({ url }) => {
      const response = new Response(`page ${url}`, { headers: { "content-type": "text/html" } });
      if (url.endsWith(".html")) Object.defineProperty(response, "redirected", { value: true });
      return response;
    });
    const page = stored.get("welcome/privacy.html");
    expect(page.redirected).toBe(false);
    expect(page.headers.get("content-type")).toBe("text/html");
    expect(await page.text()).toBe("page welcome/privacy.html");
    expect(await stored.get("./").text()).toBe("page ./");
  });

  it("fails when a core file is missing, so a broken version never takes over, and leaves no half cache", async () => {
    await expect(install(["gone.js"], async () => new Response("", { status: 404 }))).rejects.toThrow("gone.js");
  });

  it("installs when only a file outside the core is missing, and tries it twice", async () => {
    const tries = [];
    const stored = await install(["./", "assets/app.js", "assets/lazy.js"], async ({ url }) => {
      tries.push(url);
      return url.includes("lazy") ? new Response("", { status: 404 }) : new Response(url);
    }, ["./", "assets/app.js"]);
    expect(await stored.get("assets/app.js").text()).toBe("assets/app.js");
    expect(stored.has("assets/lazy.js")).toBe(false);
    expect(tries.filter((url) => url.includes("lazy"))).toHaveLength(2);
  });
});

describe("worker fetch", () => {
  // Runs the worker's fetch handler for one GET of `path` against a fake cache; the network answers with
  // `answer`. Returns whether the worker took the request over, and what it put in the cache.
  const fetchOnce = async (path, answer, cached = new Map()) => {
    const puts = [];
    const cache = {
      match: async (request) => cached.get(request.url),
      put: async (request, response) => void puts.push(request.url),
    };
    const on = {};
    const self = { addEventListener: (type, run) => (on[type] = run), location: new URL("https://x.io/") };
    new Function("self", "caches", "fetch", workerSource({ version: "abc", urls: ["./"] }))(self, { open: async () => cache, keys: async () => [], match: async () => undefined }, async () => answer());
    const request = { url: `https://x.io${path}`, method: "GET", mode: "cors" };
    let taken = false;
    let reply;
    on.fetch({ request, respondWith: (promise) => ((taken = true), (reply = promise)) });
    if (taken) await reply;
    return { taken, puts };
  };
  const ok = (headers = {}) => Object.defineProperty(new Response("x", { headers }), "type", { value: "basic" });

  it("keeps a file it fetched for next time", async () => {
    expect((await fetchOnce("/assets/a.js", () => ok())).puts).toEqual(["https://x.io/assets/a.js"]);
  });

  it("never touches the text pages of the MCP server or a live session's address", async () => {
    const cached = new Map([["https://x.io/mcp", new Response("old")]]);
    for (const path of ["/mcp", "/mcp/", "/mcp/s/abc", "/.well-known/openai-apps-challenge"]) {
      const result = await fetchOnce(path, () => ok(), cached);
      expect(result, path).toEqual({ taken: false, puts: [] });
    }
  });

  it("does not keep an answer that says no-store", async () => {
    const result = await fetchOnce("/anything", () => ok({ "cache-control": "no-store" }));
    expect(result.puts).toEqual([]);
  });
});

describe("shouldRegister", () => {
  const at = (href) => new URL(href);
  const base = { prod: true, hasWorker: true, handoff: false };
  it("registers on the https site and on localhost", () => {
    expect(shouldRegister({ ...base, location: at("https://nasif-naseef.github.io/shortlist-resume/") })).toBe(true);
    expect(shouldRegister({ ...base, location: at("http://localhost:4173/") })).toBe(true);
  });
  it("never in dev, over plain http, on 127.0.0.1 (the engine), with a hand-off or without support", () => {
    expect(shouldRegister({ ...base, prod: false, location: at("https://x.io/") })).toBe(false);
    expect(shouldRegister({ ...base, location: at("http://example.com/") })).toBe(false);
    expect(shouldRegister({ ...base, location: at("http://127.0.0.1:5000/") })).toBe(false);
    expect(shouldRegister({ ...base, location: at("file:///tmp/index.html") })).toBe(false);
    expect(shouldRegister({ ...base, handoff: true, location: at("http://localhost:4173/") })).toBe(false);
    expect(shouldRegister({ ...base, hasWorker: false, location: at("https://x.io/") })).toBe(false);
  });
});

describe("registerWorker", () => {
  const fakeContainer = (controller) => {
    const container = new EventTarget();
    container.controller = controller;
    const registration = new EventTarget();
    registration.update = vi.fn(() => Promise.resolve());
    container.register = vi.fn(() => Promise.resolve(registration));
    return { container, registration };
  };

  const install = (registration) => {
    const worker = new EventTarget();
    worker.postMessage = vi.fn();
    registration.installing = worker;
    registration.dispatchEvent(new Event("updatefound"));
    worker.state = "installed";
    worker.dispatchEvent(new Event("statechange"));
    return worker;
  };

  it("offers an update when a new worker installs behind an old one, and reloads this tab once it takes over", async () => {
    const { container, registration } = fakeContainer({});
    const onUpdate = vi.fn();
    const reload = vi.fn();
    await registerWorker({ onUpdate, container, reload });
    expect(container.register).toHaveBeenCalledWith("./sw.js");
    const worker = install(registration);
    expect(onUpdate).toHaveBeenCalledTimes(1);
    onUpdate.mock.calls[0][0]();
    expect(worker.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
    container.dispatchEvent(new Event("controllerchange"));
    container.dispatchEvent(new Event("controllerchange"));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("does not reload a tab that did not press Reload; it offers a plain Reload instead", async () => {
    const { container, registration } = fakeContainer({});
    const onUpdate = vi.fn();
    const reload = vi.fn();
    await registerWorker({ onUpdate, container, reload });
    install(registration); // offered, and this tab says Later
    container.dispatchEvent(new Event("controllerchange")); // another tab applied it
    expect(reload).not.toHaveBeenCalled();
    expect(onUpdate).toHaveBeenCalledTimes(2);
    onUpdate.mock.calls[1][0](); // this tab's Reload is now just a reload
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("reloads a tab that opened without a worker once it presses Reload", async () => {
    const { container, registration } = fakeContainer(null);
    const onUpdate = vi.fn();
    const reload = vi.fn();
    await registerWorker({ onUpdate, container, reload });
    container.dispatchEvent(new Event("controllerchange")); // the first install claims the tab
    expect(reload).not.toHaveBeenCalled();
    container.controller = {};
    const worker = install(registration); // a later version
    expect(onUpdate).toHaveBeenCalledTimes(1);
    onUpdate.mock.calls[0][0]();
    expect(worker.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
    container.dispatchEvent(new Event("controllerchange"));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("offers a version that was already waiting", async () => {
    const { container, registration } = fakeContainer({});
    registration.waiting = { postMessage: vi.fn() };
    const onUpdate = vi.fn();
    await registerWorker({ onUpdate, container, reload: vi.fn() });
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it("stays quiet on a first visit (no old version)", async () => {
    const { container, registration } = fakeContainer(null);
    const onUpdate = vi.fn();
    const reload = vi.fn();
    await registerWorker({ onUpdate, container, reload });
    const worker = new EventTarget();
    registration.installing = worker;
    registration.dispatchEvent(new Event("updatefound"));
    worker.state = "installed";
    worker.dispatchEvent(new Event("statechange"));
    container.dispatchEvent(new Event("controllerchange"));
    expect(onUpdate).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });
});
