import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { readHistoryState } from "../nav";
import { mount, seed, sampleResume } from "../testing";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const saved = () => JSON.parse(localStorage.getItem("resume:v2"));

describe("the cover letter", () => {
  it("is the letter's own words on the left and the letter's page on the right, saved as you type", async () => {
    seed(sampleResume);
    const user = userEvent.setup();
    mount({ initial: { view: "letter" } });
    await screen.findByRole("heading", { name: "Write a cover letter" });
    expect(document.querySelector(".stage .resume.letter")).toBeTruthy();
    expect(document.querySelector(".stage").getAttribute("aria-label")).toBe("Your letter");
    await user.type(screen.getByLabelText("Company"), "Acme");
    await user.type(screen.getByLabelText("Letter"), "I would like to apply.");
    expect(saved().letter).toMatchObject({ company: "Acme", body: "I would like to apply." });
    expect(document.querySelector(".letter").textContent).toContain("I would like to apply.");
    // The section bar is not shown on this screen, and the resume's faint example is not on the letter.
    expect(document.querySelector(".dock").hidden).toBe(true);
    expect(document.querySelectorAll("[data-sample]")).toHaveLength(0);
  });

  it("cannot save an empty letter as a PDF, and can once it has words", async () => {
    seed(sampleResume);
    const user = userEvent.setup();
    mount({ initial: { view: "letter" } });
    await screen.findByRole("heading", { name: "Write a cover letter" });
    const save = screen.getByRole("button", { name: "Save letter as PDF" });
    expect(save).toBeDisabled();
    await user.type(screen.getByLabelText("Letter"), "Hello");
    await waitFor(() => expect(save).toBeEnabled());
  });

  it("offers two example openings to read", async () => {
    mount({ initial: { view: "letter" } });
    await screen.findByRole("heading", { name: "Write a cover letter" });
    expect(document.querySelectorAll(".examples li")).toHaveLength(2);
  });

  it("opens from the history entry the engine pushes to print the letter (engine/lib/render.js)", () => {
    expect(readHistoryState({ shortlist: { view: "letter", params: {} } })).toEqual({ view: "letter", params: {} });
  });
});
