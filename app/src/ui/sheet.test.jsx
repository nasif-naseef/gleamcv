import { act, fireEvent, render, screen } from "@testing-library/react";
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
