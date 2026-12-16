import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { newResume } from "../../resume/styles";
import { useFit } from "./useFit";

// A fake page: two pages and two lines over until the spacing is compact.
const measure = vi.fn(async (r) => (r.theme.spacing === "compact" ? { pages: 1, lines: 0 } : { pages: 2, lines: 2 }));
const setup = (pages = 2, resume = newResume("a4", "professional"), extra = {}) => {
  const app = { resume, pages, setTheme: vi.fn(), toast: vi.fn(), ...extra };
  const view = renderHook((p) => useFit(p, { measure, wait: 0 }), { initialProps: app });
  return { app, ...view };
};

describe("fit to one page", () => {
  it("says it fits when there is one page, without measuring", () => {
    measure.mockClear();
    const { result } = setup(1);
    expect(result.current.say).toBe("Fits one page");
    expect(measure).not.toHaveBeenCalled();
  });

  it("says how many lines over and offers the change, but changes nothing by itself", async () => {
    const { result, app } = setup();
    await waitFor(() => expect(result.current.state).toBe("over"));
    expect(result.current.say).toBe("Two lines over. Fit to one page?");
    expect(app.setTheme).not.toHaveBeenCalled();
  });

  it("applies the change on request and takes it back with one undo", async () => {
    const { result, app, rerender } = setup();
    await waitFor(() => expect(result.current.state).toBe("over"));
    const before = app.resume.theme.spacing;
    act(() => {
      result.current.fit();
      // the page takes the change in the same moment
      rerender({ ...app, pages: 1, resume: { ...app.resume, theme: { ...app.resume.theme, spacing: "compact" } } });
    });
    expect(app.setTheme).toHaveBeenCalledWith(expect.objectContaining({ spacing: "compact" }));
    expect(result.current.say).toBe("Fits one page");
    expect(app.toast).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ label: "Undo" }));
    act(() => result.current.undo());
    expect(app.setTheme).toHaveBeenLastCalledWith(expect.objectContaining({ spacing: before }));
  });

  it("says plainly when nothing small enough would fit", async () => {
    const stuck = vi.fn(async () => ({ pages: 3, lines: 40 }));
    const app = { resume: newResume("a4", "professional"), pages: 3, setTheme: vi.fn(), toast: vi.fn() };
    const { result } = renderHook(() => useFit(app, { measure: stuck, wait: 0 }));
    await waitFor(() => expect(result.current.state).toBe("stuck"));
    expect(result.current.say).toMatch(/Three pages/);
    expect(result.current.change).toBeNull();
  });
});
