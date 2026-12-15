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
