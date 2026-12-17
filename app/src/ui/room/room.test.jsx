import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Room from "./Room";
import { createRoom } from "./flow";

// A WebGL context that records what it is asked to draw.
function fakeGl() {
  const calls = [];
  const gl = new Proxy(
    { calls },
    {
      get(target, name) {
        if (name in target) return target[name];
        if (name === "getShaderParameter" || name === "getProgramParameter") return () => true;
        if (name === "getExtension") return () => null;
        if (typeof name === "string" && /^[A-Z_]+$/.test(name)) return 1;
        return (...args) => {
          calls.push([name, ...args]);
          return {};
        };
      },
    }
  );
  return gl;
}

let frames;
let now;
let gl;
let motion;
const realGetContext = HTMLCanvasElement.prototype.getContext;

// Runs queued animation frames, each `ms` apart.
function tick(ms, count = 1) {
  for (let i = 0; i < count; i++) {
    now += ms;
    const run = frames.splice(0);
    run.forEach((cb) => cb(now));
  }
}
const draws = () => gl.calls.filter(([name]) => name === "drawArrays").length;

beforeEach(() => {
  frames = [];
  now = 1000;
  gl = fakeGl();
  motion = { matches: false, listeners: [] };
  HTMLCanvasElement.prototype.getContext = () => gl;
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => frames.push(cb));
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
  vi.spyOn(window.performance, "now").mockImplementation(() => now);
  window.matchMedia = (query) => ({
    matches: query.includes("reduced-motion") ? motion.matches : false,
    addEventListener: (_, fn) => motion.listeners.push(fn),
    removeEventListener: () => {},
  });
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
});
afterEach(() => {
  HTMLCanvasElement.prototype.getContext = realGetContext;
  vi.restoreAllMocks();
  vi.useRealTimers();
  document.documentElement.removeAttribute("style");
  delete window.matchMedia;
});

describe("createRoom", () => {
  it("gives nothing back without WebGL, so the CSS window stays", () => {
    HTMLCanvasElement.prototype.getContext = () => null;
    expect(createRoom(document.body)).toBeNull();
  });

  it("draws about 30 frames a second, not one per display frame", () => {
    const host = document.createElement("div");
    const room = createRoom(host);
    expect(host.querySelector("canvas")).not.toBeNull();
    tick(16.7, 60); // one second on a 60 Hz screen
    expect(draws()).toBeGreaterThan(25);
    expect(draws()).toBeLessThan(35);
    room.destroy();
    expect(host.querySelector("canvas")).toBeNull();
  });

  it("draws one still frame with reduced motion and never starts a loop", () => {
    motion.matches = true;
    const room = createRoom(document.createElement("div"));
    expect(draws()).toBe(1);
    expect(frames).toHaveLength(0);
    room.pulse(10, 10);
    room.still();
    expect(frames).toHaveLength(0);
    room.destroy();
  });

  it("does not run in a hidden tab", () => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    const room = createRoom(document.createElement("div"));
    tick(40, 3);
    expect(draws()).toBe(0);
    room.destroy();
  });

  it("holds still while someone types, costs no frame for each key, and moves again after", () => {
    vi.useFakeTimers();
    const room = createRoom(document.createElement("div"));
    tick(34, 10);
    room.still(1700);
    tick(34, 50); // the picture eases to a stop
    const stopped = draws();
    expect(frames).toHaveLength(0);
    room.still(1700);
    room.still(1700);
    expect(frames).toHaveLength(0); // a key press while still does not draw
    vi.advanceTimersByTime(1800);
    tick(34, 5);
    expect(draws()).toBeGreaterThan(stopped);
    room.destroy();
  });

  it("steps its resolution down on a slow machine, then stops and says so", () => {
    const onSlow = vi.fn();
    const room = createRoom(document.createElement("div"), { onSlow });
    const first = room.info.width;
    tick(100, 80); // ten frames a second
    expect(room.info.width).toBeLessThan(first);
    tick(100, 600);
    expect(onSlow).toHaveBeenCalledTimes(1);
    expect(room.info.gaveUp).toBe(true);
    expect(frames).toHaveLength(0);
    room.destroy();
  });

  it("judges a very slow machine in seconds: the slower it is, the sooner", () => {
    const onSlow = vi.fn();
    const room = createRoom(document.createElement("div"), { onSlow });
    const first = room.info.width;
    tick(200, 12); // five frames a second: about two and a half seconds
    expect(room.info.width).toBeLessThan(first);
    tick(200, 40); // and a few more seconds to the end of the steps
    expect(room.info.gaveUp).toBe(true);
    expect(onSlow).toHaveBeenCalledTimes(1);
    room.destroy();
  });

  it("does not step down for a hitch or two on a machine that is keeping up", () => {
    const room = createRoom(document.createElement("div"));
    const first = room.info.width;
    tick(34, 30);
    tick(120, 2); // two long frames, say a heavy render
    tick(34, 60);
    expect(room.info.width).toBe(first);
    room.destroy();
  });

  it("stops at the first key instead of easing out under the next ones", () => {
    window.cancelAnimationFrame.mockImplementation(() => frames.splice(0));
    const room = createRoom(document.createElement("div"));
    tick(34, 10);
    room.still(1700);
    expect(frames).toHaveLength(0);
    expect(room.info.rate).toBe(0);
    room.destroy();
  });

  it("draws the new colour on top of the old one when the resume's colour changes", () => {
    const room = createRoom(document.createElement("div"));
    tick(34, 3);
    document.documentElement.style.setProperty("--h", "42");
    return Promise.resolve().then(() => {
      expect(room.info.colours).toBe(2);
      const before = draws();
      tick(34, 1);
      expect(draws() - before).toBe(2);
      tick(34, 60); // the change has crossed the screen
      expect(room.info.colours).toBe(1);
      room.destroy();
    });
  });

  it("stops and tells the page when the browser takes the context away", () => {
    const onLost = vi.fn();
    const host = document.createElement("div");
    const room = createRoom(host, { onLost });
    host.querySelector("canvas").dispatchEvent(new Event("webglcontextlost"));
    expect(onLost).toHaveBeenCalled();
    expect(host.querySelector("canvas")).toBeNull();
    room.destroy();
  });
});

describe("<Room>", () => {
  it("shows the CSS window when WebGL is missing", async () => {
    HTMLCanvasElement.prototype.getContext = () => null;
    vi.stubGlobal("requestIdleCallback", (cb) => cb());
    const { container } = render(<Room />);
    await act(async () => {});
    expect(container.querySelector(".room")).toHaveAttribute("data-room", "css");
    expect(container.querySelector(".room-window")).not.toBeNull();
    expect(container.querySelector(".room")).toHaveAttribute("aria-hidden", "true");
    vi.unstubAllGlobals();
  });

  it("starts the picture only after the page is usable, and holds it still on input", async () => {
    vi.stubGlobal("requestIdleCallback", (cb) => cb());
    const { container, unmount } = render(<Room pace={0.5} />);
    await act(async () => {});
    expect(container.querySelector(".room")).toHaveAttribute("data-room", "flow");
    tick(34, 6);
    const typing = document.createElement("input");
    document.body.append(typing);
    typing.dispatchEvent(new Event("input", { bubbles: true }));
    tick(34, 40);
    expect(frames).toHaveLength(0);
    unmount();
    typing.remove();
    expect(container.querySelector("canvas")).toBeNull();
    vi.unstubAllGlobals();
  });
});
