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

  it("changes the version when any file's bytes change, and only then", () => {
    const a = precacheManifest([file("index.html", "a"), file("assets/x.js", "1")]);
    const same = precacheManifest([file("assets/x.js", "1"), file("index.html", "a")]);
    const changed = precacheManifest([file("index.html", "a"), file("assets/x.js", "2")]);
    expect(same.version).toBe(a.version);
    expect(changed.version).not.toBe(a.version);
    expect(a.version).toMatch(/^[0-9a-f]{12}$/);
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
  const install = async (urls, fetch) => {
    const stored = new Map();
    const cache = {
      put: async (request, response) => void stored.set(request.url, response),
      addAll: async (requests) => {
        for (const request of requests) stored.set(request.url, await fetch(request));
      },
    };
    const on = {};
    const self = { addEventListener: (type, run) => (on[type] = run), location: new URL("https://x.io/") };
    const Request = function (url) {
      this.url = url;
    };
    new Function("self", "caches", "fetch", "Request", workerSource({ version: "abc", urls }))(self, { open: async () => cache }, fetch, Request);
    let done;
    on.install({ waitUntil: (promise) => (done = promise) });
    await done;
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

  it("fails when a file is missing, so a broken version never takes over", async () => {
    await expect(install(["gone.js"], async () => new Response("", { status: 404 }))).rejects.toThrow("gone.js");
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

  it("offers an update when a new worker installs behind an old one, and reloads once it takes over", async () => {
    const { container, registration } = fakeContainer({});
    const onUpdate = vi.fn();
    const reload = vi.fn();
    await registerWorker({ onUpdate, container, reload });
    expect(container.register).toHaveBeenCalledWith("./sw.js");
    const worker = new EventTarget();
    worker.postMessage = vi.fn();
    registration.installing = worker;
    registration.dispatchEvent(new Event("updatefound"));
    worker.state = "installed";
    worker.dispatchEvent(new Event("statechange"));
    expect(onUpdate).toHaveBeenCalledTimes(1);
    onUpdate.mock.calls[0][0]();
    expect(worker.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
    container.dispatchEvent(new Event("controllerchange"));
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
