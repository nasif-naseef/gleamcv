import React from "react";
import { expect, it, vi } from "vitest";
import { act, render, screen, fireEvent } from "@testing-library/react";
import UpdatePrompt from "./UpdatePrompt";

it("shows nothing until a version is waiting, then applies or hides it", () => {
  let notify;
  const subscribe = (callback) => {
    notify = callback;
    return () => {};
  };
  render(<UpdatePrompt subscribe={subscribe} />);
  expect(screen.queryByText("A new version is ready.")).toBeNull();
  const apply = vi.fn();
  act(() => notify(apply));
  expect(screen.getByRole("status")).toHaveTextContent("A new version is ready.");
  fireEvent.click(screen.getByRole("button", { name: "Reload" }));
  expect(apply).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Later" }));
  expect(screen.queryByText("A new version is ready.")).toBeNull();
});
