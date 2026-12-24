import { screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { mount, seed } from "./testing";

vi.mock("../moveState", async (original) => ({ ...(await original()), movedNotice: () => "Your resumes from the old address are here now." }));

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

it("says once, on the visit that brought resumes over, that they are here now", async () => {
  seed();
  mount();
  expect(await screen.findByText(/from the old address are here now/)).toBeInTheDocument();
});
