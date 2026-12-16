import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { normalizeResume } from "../../resume/model";
import { restyle } from "../../resume/styles";
import ResumePreview from "./ResumePreview";
import Paper, { pageContent } from "./Paper";
import { PAPERS } from "../../resume/paper";

const resume = (template, edit = (r) => r) =>
  restyle(edit(normalizeResume({ info: { name: "Maya Okafor", subtitle: "Product Manager" }, experience: [{ postname: "Senior PM", company: "Ledgerwise", from: "2022", to: "", expdesc: "Owned invoicing" }], theme: { template } })));

describe("what a new template's page root carries", () => {
  it("a Paper gives the root its page count and sizes, so a tinted strip can run down every page", () => {
    const { container } = render(
      <Paper paper={PAPERS.a4}>
        <ResumePreview resume={resume("margin")} />
      </Paper>
    );
    const root = container.querySelector(".resume");
    expect(root.style.getPropertyValue("--pages")).toBe("1");
    expect(root.style.getPropertyValue("--page-content")).toBe(`${pageContent(PAPERS.a4)}px`);
    expect(root.style.getPropertyValue("--sheet-h")).toBe(`${PAPERS.a4.height}px`);
    expect(root.style.getPropertyValue("--r-zoom")).toBe("1");
  });

  it("outside a Paper (a gallery picture) it is one page of its own paper", () => {
    const { container } = render(<ResumePreview resume={resume("margin", (r) => ({ ...r, theme: { ...r.theme, paper: "letter" } }))} />);
    expect(container.querySelector(".resume").style.getPropertyValue("--sheet-h")).toBe(`${PAPERS.letter.height}px`);
  });

  it("a band head on the page asks for a first page with no top margin; a plain head, or a small picture of the page, does not", () => {
    const rule = (container) => [...container.querySelectorAll("style")].some((s) => s.textContent.includes("@page"));
    const page = (name) => render(<Paper paper={PAPERS.a4}><ResumePreview resume={resume(name)} /></Paper>).container;
    expect(rule(page("band"))).toBe(true);
    expect(rule(page("quiet"))).toBe(false);
    // @page is global: a band thumbnail in the gallery must not take the top margin off every print.
    expect(rule(render(<ResumePreview resume={resume("band")} />).container)).toBe(false);
  });

  it("an old template's root gets none of it", () => {
    const { container } = render(<ResumePreview resume={resume("rail")} />);
    const root = container.querySelector(".resume");
    expect(root.style.getPropertyValue("--pages")).toBe("");
    expect(root.style.getPropertyValue("--r-zoom")).toBe("");
  });

  it("an entry that holds only a description is marked as a note; one with a title is not", () => {
    const { container } = render(
      <ResumePreview
        resume={resume("quiet", (r) => ({ ...r, experience: [...r.experience, { postname: "", company: "", from: "", to: "", expdesc: "A note with nothing else", roles: [] }] }))}
      />
    );
    const items = [...container.querySelectorAll(".r-items > article")];
    expect(items.map((a) => a.classList.contains("r-bare"))).toEqual([false, true]);
  });
});
