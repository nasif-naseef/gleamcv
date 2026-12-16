import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SharedView from "./SharedView";
import { encodeShare } from "../resume/share";
import { normalizeResume } from "../resume/model";

const printed = vi.fn(async () => {});
vi.mock("react-to-print", () => ({ useReactToPrint: () => printed }));

beforeEach(() => printed.mockClear());

describe("a shared resume", () => {
  it("prints with Ctrl+P the way the Print button does", async () => {
    const payload = await encodeShare({ resume: normalizeResume({ info: { name: "Ada Lovelace" } }) });
    render(<SharedView payload={payload} onDone={() => {}} />);
    await screen.findByText(/A shared resume from Ada Lovelace/);
    const event = new KeyboardEvent("keydown", { key: "p", ctrlKey: true, cancelable: true, bubbles: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    await waitFor(() => expect(printed).toHaveBeenCalledTimes(1));
  });
});
