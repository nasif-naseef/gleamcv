import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mount, seed } from "../testing";
import { PEOPLE } from "../../import/fixtures/people.js";
import { linkedinZip } from "../../import/fixtures/linkedin.js";
import { draftKey } from "../../import/draft";

const person = PEOPLE[0];
const zipFile = () => new File([linkedinZip(person)], "Basic_LinkedInDataExport.zip", { type: "application/zip" });
const choose = async (file) => {
  const input = await screen.findByLabelText("Choose a file to bring in");
  fireEvent.change(input, { target: { files: [file] } });
};
const resume = () => JSON.parse(localStorage.getItem("resume:v2") ?? "{}");

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("bringing in an old resume", () => {
  it("shows what can be read, and where LinkedIn keeps its export", async () => {
    mount({ initial: { view: "import" } });
    expect(await screen.findByRole("heading", { name: "Bring in an old resume" })).toBeTruthy();
    expect(screen.getByText(/Get a copy of your data/)).toBeTruthy();
  });

  it("checks one part at a time and builds the page as parts are confirmed", async () => {
    mount({ initial: { view: "import" } });
    await choose(zipFile());
    expect(await screen.findByRole("heading", { name: "Here’s what we found" })).toBeTruthy();
    expect(screen.getByText(/read on this device/)).toBeTruthy();
    expect(screen.getByText(/0 of \d+ checked/)).toBeTruthy();
    expect(resume().info?.name ?? "").toBe("");
    await userEvent.click(screen.getByRole("button", { name: /Looks right/ }));
    await waitFor(() => expect(resume().info.name).toBe(person.name));
    expect(screen.getByText(/1 of \d+ checked/)).toBeTruthy();
  });

  it("lets a field be corrected before it goes on the page", async () => {
    mount({ initial: { view: "import" } });
    await choose(zipFile());
    const name = await screen.findByLabelText("Your name");
    await userEvent.clear(name);
    await userEvent.type(name, "Corrected Name");
    await userEvent.click(screen.getByRole("button", { name: /Looks right/ }));
    await waitFor(() => expect(resume().info.name).toBe("Corrected Name"));
  });

  it("leaves a skipped part off the page", async () => {
    mount({ initial: { view: "import" } });
    await choose(zipFile());
    await screen.findByLabelText("Your name");
    await userEvent.click(screen.getByRole("button", { name: "Skip" }));
    await waitFor(() => expect(screen.getByText(/1 of \d+ checked/)).toBeTruthy());
    expect(resume().info?.name ?? "").toBe("");
  });

  it("keeps progress when you leave half way", async () => {
    const first = mount({ initial: { view: "import" } });
    await choose(zipFile());
    await screen.findByLabelText("Your name");
    await userEvent.click(screen.getByRole("button", { name: /Looks right/ }));
    await waitFor(() => expect(screen.getByText(/1 of \d+ checked/)).toBeTruthy());
    expect(localStorage.getItem(draftKey("main"))).toBeTruthy();
    first.unmount();
    mount({ initial: { view: "import" } });
    expect(await screen.findByText(/1 of \d+ checked/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Here’s what we found" })).toBeTruthy();
  });

  it("offers a way back to the unchecked parts after a reload, from the normal editor", async () => {
    const first = mount({ initial: { view: "import" } });
    await choose(zipFile());
    await screen.findByLabelText("Your name");
    await userEvent.click(screen.getByRole("button", { name: /Looks right/ }));
    await waitFor(() => expect(screen.getByText(/1 of \d+ checked/)).toBeTruthy());
    first.unmount();
    // The page now has writing, so the app opens the editor; the saved progress is offered there.
    mount({ initial: { view: "write" } });
    await userEvent.click(await screen.findByRole("button", { name: "Pick up where you left off" }));
    expect(await screen.findByText(/1 of \d+ checked/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Pick up where you left off" })).toBeNull();
  });

  it("brings it in as a new resume when the page already has writing", async () => {
    seed();
    mount({ initial: { view: "import" } });
    await choose(zipFile());
    await screen.findByRole("heading", { name: "Here’s what we found" });
    const index = JSON.parse(localStorage.getItem("resumes:index"));
    expect(index.items.length).toBe(2);
    expect(resume().info.name).toBe("Maya Okafor");
    await waitFor(() => expect(JSON.parse(localStorage.getItem("resumes:index")).items.some((i) => /imported/.test(i.name))).toBe(true));
  });

  it("says plainly what went wrong", async () => {
    mount({ initial: { view: "import" } });
    await choose(new File([new Uint8Array([1, 2, 3, 4, 5, 6])], "photo.png", { type: "image/png" }));
    const note = await screen.findByText(/can't read|can’t read|isn't a|not a/i);
    expect(note).toBeTruthy();
    expect(screen.getByLabelText("Choose a file to bring in")).toBeTruthy();
  });

  it("refuses a file that is too big without reading it", async () => {
    mount({ initial: { view: "import" } });
    const big = new File([new Uint8Array(8)], "big.pdf", { type: "application/pdf" });
    Object.defineProperty(big, "size", { value: 30 * 1024 * 1024 });
    await choose(big);
    expect(await screen.findByText(/too big/)).toBeTruthy();
  });
});
