import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Mark from "./Mark";

afterEach(() => vi.restoreAllMocks());

const litBar = (container) => container.querySelectorAll("rect")[2];

describe("the logo", () => {
  it("is three bars on a tile, the middle one stepped out, and is hidden from screen readers", () => {
    const { container } = render(<Mark />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    const bars = [...container.querySelectorAll("rect")].slice(1).map((r) => [Number(r.getAttribute("x")), Number(r.getAttribute("y"))]);
    expect(bars).toEqual([[9, 12], [18, 21], [9, 30]]);
  });

  it("keeps every edge on a multiple of three, so it is crisp at 16 and 32 pixels", () => {
    const { container } = render(<Mark />);
    for (const r of [...container.querySelectorAll("rect")].slice(1)) {
      for (const a of ["x", "y", "width", "height"]) expect(Number(r.getAttribute(a)) % 3, a).toBe(0);
    }
  });

  it("can be drawn without its tile, in the colour of the text around it", () => {
    const { container } = render(<Mark tile={false} />);
    expect(container.querySelectorAll("rect")).toHaveLength(3);
    expect(container.querySelector("g")).toHaveAttribute("fill", "currentColor");
  });

  it("moves the lit bar once each time something is saved, not on arrival", () => {
    const animate = vi.fn();
    Element.prototype.animate = animate;
    const { container, rerender } = render(<Mark saved={0} />);
    expect(animate).not.toHaveBeenCalled();
    rerender(<Mark saved={1} />);
    expect(animate).toHaveBeenCalledTimes(1);
    rerender(<Mark saved={1} />);
    expect(animate).toHaveBeenCalledTimes(1);
    expect(litBar(container)).toBeTruthy();
    delete Element.prototype.animate;
  });

  it("stays still with reduced motion", () => {
    const animate = vi.fn();
    Element.prototype.animate = animate;
    window.matchMedia = () => ({ matches: true });
    const { rerender } = render(<Mark saved={0} />);
    rerender(<Mark saved={1} />);
    expect(animate).not.toHaveBeenCalled();
    delete Element.prototype.animate;
    delete window.matchMedia;
  });
});
