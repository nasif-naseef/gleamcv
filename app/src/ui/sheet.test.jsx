import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePhoneSheet } from "./sheet";
import { spring } from "./spring";

const media = (matches) => {
  window.matchMedia = vi.fn((query) => ({ matches: matches(query), media: query, addEventListener() {}, removeEventListener() {} }));
};
afterEach(() => {
  delete window.matchMedia;
  vi.restoreAllMocks();
});

// The phone sheet's handle and one element that follows it.
function Sheet() {
  const sheet = usePhoneSheet();
  return (
    <div>
      <section ref={sheet.follow} data-testid="panel" />
      <div role="slider" tabIndex={0} aria-label="Panel height" aria-valuenow={sheet.stop} {...sheet.handle} />
      <output data-testid="phone">{String(sheet.phone)}</output>
    </div>
  );
}

describe("the phone sheet", () => {
  beforeEach(() => {
    window.innerHeight = 800;
    // Reduced motion: springs jump, so positions can be read straight away.
    media((q) => q.includes("max-width") || q.includes("reduced-motion"));
  });

  it("starts at the half height and moves with the panel's own variable only", () => {
    render(<Sheet />);
    expect(screen.getByTestId("phone")).toHaveTextContent("true");
    expect(screen.getByTestId("panel").style.getPropertyValue("--y")).toBe("320px"); // 0.4 of 800
    expect(document.documentElement.style.getPropertyValue("--y")).toBe("");
  });

  it("picks a height with the arrow keys, Home and End, and steps round with Enter", () => {
    render(<Sheet />);
    const handle = screen.getByRole("slider");
    const y = () => screen.getByTestId("panel").style.getPropertyValue("--y");
    fireEvent.keyDown(handle, { key: "ArrowUp" });
    expect(y()).toBe("0px");
    fireEvent.keyDown(handle, { key: "End" });
    expect(y()).toBe("528px"); // 0.66 of 800
    fireEvent.keyDown(handle, { key: "ArrowDown" }); // already lowest: stays
    expect(y()).toBe("528px");
    fireEvent.keyDown(handle, { key: "Enter" });
    expect(y()).toBe("0px"); // wraps to tall
    fireEvent.keyDown(handle, { key: "Home" });
    expect(y()).toBe("0px");
  });

  it("settles on the nearest height after a drag", () => {
    render(<Sheet />);
    const handle = screen.getByRole("slider");
    fireEvent.pointerDown(handle, { clientY: 300, pointerId: 1, timeStamp: 0 });
    fireEvent.pointerMove(handle, { clientY: 560, pointerId: 1, timeStamp: 400 }); // dragged far down
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect(screen.getByTestId("panel").style.getPropertyValue("--y")).toBe("528px");
  });

  it("opens a low sheet when the handle is tapped, and steps a half one up and a tall one back to half", () => {
    render(<Sheet />);
    const handle = screen.getByRole("slider");
    const y = () => screen.getByTestId("panel").style.getPropertyValue("--y");
    const tap = () => {
      fireEvent.pointerDown(handle, { clientY: 700, pointerId: 1, timeStamp: 0 });
      fireEvent.pointerUp(handle, { clientY: 702, pointerId: 1 });
    };
    fireEvent.keyDown(handle, { key: "End" });
    expect(y()).toBe("528px");
    tap(); // low -> half
    expect(y()).toBe("320px");
    tap(); // half -> tall
    expect(y()).toBe("0px");
    tap(); // tall -> half
    expect(y()).toBe("320px");
  });

  it("is not a sheet on a wide screen", () => {
    media(() => false);
    render(<Sheet />);
    expect(screen.getByTestId("phone")).toHaveTextContent("false");
  });
});

describe("the spring", () => {
  it("jumps straight to the target with reduced motion", () => {
    media((q) => q.includes("reduced-motion"));
    const seen = [];
    const s = spring((x) => seen.push(x));
    s.to(10);
    s.to(40);
    expect(seen).toEqual([10, 40]);
  });

  it("moves in steps, can be re-aimed in flight, and ends exactly on target", () => {
    media(() => false);
    let now = 0;
    const frames = [];
    vi.stubGlobal("requestAnimationFrame", (fn) => frames.push(fn) && frames.length);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const seen = [];
    const s = spring((x) => seen.push(x), { response: 0.2 });
    s.to(0);
    s.to(100); // starts moving
    const run = (n) => {
      for (let i = 0; i < n && frames.length; i++) {
        now += 16;
        frames.shift()(now);
      }
    };
    run(5);
    const midway = seen.at(-1);
    expect(midway).toBeGreaterThan(0);
    expect(midway).toBeLessThan(100);
    s.to(20); // re-aimed while moving
    run(200);
    expect(seen.at(-1)).toBe(20);
    vi.unstubAllGlobals();
  });
});

// The editor as a whole on a phone (testing.jsx mounts Shell).
describe("the sheet in the editor", () => {
  const phoneMedia = () => {
    window.innerHeight = 800;
    window.matchMedia = vi.fn((q) => ({ matches: q.includes("max-width") || q.includes("reduced-motion"), media: q, addEventListener() {}, removeEventListener() {} }));
  };
  const panelY = () => document.querySelector("#panel").style.getPropertyValue("--y");
  const handleName = () => screen.getByRole("slider");

  it("gives the handle a plain name and plain height words", async () => {
    const { mount } = await import("./testing.jsx");
    phoneMedia();
    mount({ initial: { view: "write/about" } });
    expect(handleName()).toHaveAccessibleName("How tall the panel is");
    expect(handleName()).toHaveAttribute("aria-valuetext", "Middle");
  });

  it("opens the middle height on the screen after Start, and every section", async () => {
    const { mount } = await import("./testing.jsx");
    phoneMedia();
    mount({ initial: { view: "start" } });
    await screen.findByRole("heading", { name: "What is this resume for?" });
    expect(panelY()).toBe("0px"); // Start stays tall
    await act(async () => fireEvent.click(await screen.findByRole("button", { name: /My next job/ })));
    await screen.findByRole("navigation", { name: "Sections" });
    await waitFor(() => expect(panelY()).toBe("320px"));
  });

  it("keeps a height the person chose when moving between sections", async () => {
    const { mount } = await import("./testing.jsx");
    phoneMedia();
    mount({ initial: { view: "write/about" } });
    await screen.findByRole("heading", { level: 1 });
    fireEvent.keyDown(handleName(), { key: "Home" });
    expect(panelY()).toBe("0px");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Skills" })));
    expect(panelY()).toBe("0px");
  });
});

describe("the keyboard", () => {
  it("lifts the panel above the keyboard and goes up to tall when little room is left", async () => {
    const { useKeyboardLift } = await import("./sheet");
    window.matchMedia = vi.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    window.innerHeight = 800;
    const listeners = {};
    window.visualViewport = { height: 800, offsetTop: 0, addEventListener: (n, f) => (listeners[n] = f), removeEventListener() {} };
    const setStop = vi.fn();
    const scroll = { current: null };
    function Probe() {
      useKeyboardLift({ phone: true, stop: 1, setStop, scroll });
      return (
        <div ref={(el) => (scroll.current = el)}>
          <input aria-label="Name" />
        </div>
      );
    }
    vi.useFakeTimers();
    render(<Probe />);
    const input = screen.getByLabelText("Name");
    input.getBoundingClientRect = () => ({ top: 0, bottom: 0 });
    scroll.current.getBoundingClientRect = () => ({ height: 120 });
    input.scrollIntoView = vi.fn();
    input.focus();
    window.visualViewport.height = 500; // the keyboard is up
    await act(async () => {
      listeners.resize();
    });
    expect(document.documentElement.style.getPropertyValue("--kb")).toBe("300px");
    expect(setStop).toHaveBeenCalledWith(0);
    scroll.current.getBoundingClientRect = () => ({ height: 400 });
    await act(async () => listeners.resize());
    expect(input.scrollIntoView).toHaveBeenCalled();
    input.blur();
    window.visualViewport.height = 800;
    await act(async () => listeners.resize());
    expect(document.documentElement.style.getPropertyValue("--kb")).toBe("0px");
    vi.useRealTimers();
    delete window.visualViewport;
  });
});
