import { render, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PAPERS, paperFor } from "../../resume/paper";
import { normalizeResume } from "../../resume/model";
import CoverLetter from "./CoverLetter";
import Paper from "./Paper";
import ResumePreview from "./ResumePreview";

// What the printed page holds, from a resume as it is saved. The editor's own tests cover typing; these
// cover what comes out on paper (the preview is the PDF), so none of it depends on one screen.
const page = (resume) => render(<ResumePreview resume={normalizeResume(resume)} />).container.querySelector(".resume");
const headings = (root) => [...root.querySelectorAll("h2")].map((h) => h.textContent);

describe("entries", () => {
  it("prints a certificate with who gave it", () => {
    const root = page({ info: { name: "Jane" }, certificates: [{ name: "AWS Developer", certified: "Amazon" }] });
    expect(within(root).getByRole("heading", { name: "Certificates" })).toBeInTheDocument();
    expect(within(root).getByText("AWS Developer")).toBeInTheDocument();
    expect(within(root).getByText("Amazon")).toBeInTheDocument();
  });

  it("links each entry to its own address", () => {
    const root = page({ info: { name: "Jane" }, projects: [{ name: "First", link: "https://first.example" }, { name: "Second", link: "https://second.example" }] });
    expect(within(root).getByRole("link", { name: "First link" })).toHaveAttribute("href", "https://first.example");
    expect(within(root).getByRole("link", { name: "Second link" })).toHaveAttribute("href", "https://second.example");
  });

  it("turns lines into bullets, with a hidden real bullet for the PDF's text, and gives a bare link https", () => {
    const root = page({ info: { name: "Jane", github: "github.com/jane" }, experience: [{ postname: "Dev", expdesc: "Shipped A\n- Shipped B" }] });
    expect(within(root).getByText("github.com/jane").closest("a")).toHaveAttribute("href", "https://github.com/jane");
    const items = within(root).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual(expect.arrayContaining(["•Shipped A", "•Shipped B"]));
    expect(items.find((li) => li.textContent.includes("Shipped A")).querySelector(".r-bm")).toHaveAttribute("aria-hidden", "true");
  });

  it("prints interests as tags and volunteering roles with bullets", () => {
    const root = page({
      info: { name: "Jane" },
      sections: { order: null, hidden: [], added: ["interests", "volunteering"], newPage: [] },
      interests: ["Chess"],
      volunteering: [{ role: "Mentor", desc: "Ran sessions\nWrote guides" }],
    });
    expect(within(root).getByText("Chess")).toBeInTheDocument();
    expect(within(root).getByText("Wrote guides").tagName).toBe("LI");
  });

  it("lists an earlier role at the same company under the same company name", () => {
    const root = page({ info: { name: "Jane" }, experience: [{ postname: "Senior Engineer", company: "Acme", roles: [{ postname: "Engineer", expdesc: "Built it" }] }] });
    const articles = root.querySelectorAll(".r-items > article");
    expect([...articles].map((a) => a.querySelector(".r-item-title").textContent)).toEqual(["Senior Engineer", "Engineer"]);
    expect(articles[1]).toHaveClass("r-earlier");
    expect(articles[1].querySelector(".r-org").textContent).toBe("Acme");
    expect(within(articles[1]).getByText("Built it")).toBeInTheDocument();
  });

  it("keeps the headline under the name in its own style, not an earlier role's", () => {
    const root = page({ info: { name: "Ana", subtitle: "Data Engineer" } });
    const headline = within(root.querySelector("header")).getByText("Data Engineer");
    expect(headline).toHaveClass("r-role");
    expect(headline).not.toHaveClass("r-earlier");
  });
});

describe("links", () => {
  it("never turns an unsafe scheme into an address, and gives a bare one https", () => {
    const root = page({
      info: { name: "Ana", github: "javascript:alert(1)", linkedin: " java\nscript:alert(2)", portfolio: "data:text/html,x" },
      projects: [{ name: "P", link: "javascript:alert(3)" }, { name: "Q", link: "example.com/q" }],
    });
    const hrefs = [...root.querySelectorAll("a")].map((a) => a.getAttribute("href") ?? "");
    expect(hrefs.filter((h) => /script|data:/i.test(h))).toEqual([]);
    expect(hrefs).toContain("https://example.com/q");
  });
});

describe("the page", () => {
  const skills = { info: { name: "Jane" }, skills: ["Go"], experience: [{ postname: "Dev" }] };
  const section = (root) => within(root).getByRole("heading", { name: "Skills" }).closest("section");

  it("starts a section on a new page when asked, but not in a narrow side column", () => {
    const own = page({ ...skills, mode: "professional", sections: { order: null, hidden: [], added: [], newPage: ["skills"] } });
    expect(section(own)).toHaveClass("r-new-page");
    // Developer puts Skills in the narrow side column: there is no new page there.
    const side = page({ ...skills, mode: "developer", sections: { order: null, hidden: [], added: [], newPage: ["skills"] } });
    expect(section(side)).not.toHaveClass("r-new-page");
  });

  it("leaves the photo off the page when it is hidden, and keeps it in the resume", () => {
    const resume = normalizeResume({ info: { name: "Jane", photourl: "data:image/png;base64,AAAA" }, theme: { photo: "round" } });
    expect(render(<ResumePreview resume={resume} />).container.querySelector(".r-photo")).toBeInTheDocument();
    const hidden = { ...resume, theme: { ...resume.theme, photo: "hidden" } };
    expect(render(<ResumePreview resume={hidden} />).container.querySelector(".r-photo")).toBeNull();
    expect(hidden.info.photourl).toContain("data:image");
  });

  it("carries the page options as attributes and a zoom", () => {
    const root = page({ info: { name: "Jane" }, theme: { template: "rail", align: "center", margins: "narrow", size: "large", spacing: "relaxed" } });
    expect(root).toHaveAttribute("data-align", "center");
    expect(root).toHaveAttribute("data-margins", "narrow");
    expect(root).toHaveAttribute("data-spacing", "relaxed");
    expect(root.querySelector(".r-zoom").style.zoom).toBe("1.07");
  });

  it("orders the sections for the audience, and keeps what was written when it changes", () => {
    const written = { info: { name: "Jane" }, experience: [{ postname: "Barista" }], education: [{ school: "MIT" }] };
    expect(headings(page({ ...written, mode: "professional" }))).toEqual(["Experience", "Education"]);
    const student = page({ ...written, mode: "student" });
    expect(headings(student)).toEqual(["Education", "Experience"]);
    expect(student).toHaveAttribute("data-layout", "single");
    const developer = page({ ...written, mode: "developer" });
    expect(developer).toHaveAttribute("data-layout", "two-column");
    expect(within(developer).getByText("Barista")).toBeInTheDocument();
  });

  it("prints an added section, and leaves it off when it is hidden", () => {
    const added = { info: { name: "Jane" }, languages: [{ name: "Spanish", level: "Fluent" }] };
    const on = page({ ...added, sections: { order: null, hidden: [], added: ["languages"], newPage: [] } });
    expect(within(on).getByRole("heading", { name: "Languages" })).toBeInTheDocument();
    expect(within(on).getByText("Fluent")).toBeInTheDocument();
    const off = page({ ...added, sections: { order: null, hidden: ["languages"], added: ["languages"], newPage: [] } });
    expect(within(off).queryByText("Spanish")).toBeNull();
  });

  it("sizes the sheet to its paper", () => {
    for (const id of ["a4", "letter"]) {
      const resume = normalizeResume({ info: { name: "Jane" }, theme: { paper: id } });
      const { container } = render(
        <Paper paper={paperFor(resume)}>
          <ResumePreview resume={resume} />
        </Paper>
      );
      expect(container.querySelector(".sheet")).toHaveAttribute("data-paper", id);
      expect(container.querySelector(".sheet").style.getPropertyValue("--page-w")).toBe(`${PAPERS[id].width}px`);
    }
    expect(PAPERS.letter.width).toBe(816);
  });
});

describe("the page language", () => {
  it("translates headings and Present but not what was typed", () => {
    const root = page({ info: { name: "Jane" }, experience: [{ postname: "Ingenieurin", from: "2021", to: "Present" }], theme: { language: "de" } });
    expect(root).toHaveAttribute("lang", "de");
    expect(within(root).getByRole("heading", { name: "Berufserfahrung" })).toBeInTheDocument();
    expect(within(root).getByText("2021 – heute")).toBeInTheDocument();
    expect(within(root).getByText("Ingenieurin")).toBeInTheDocument();
  });

  it("gives the cover letter its greeting and sign-off in that language", () => {
    const resume = normalizeResume({ info: { name: "Jane" }, theme: { language: "de" }, letter: { body: "Hallo." } });
    const { container } = render(<CoverLetter resume={resume} />);
    expect(within(container).getByText("Sehr geehrte Damen und Herren,")).toBeInTheDocument();
    expect(within(container).getByText("Mit freundlichen Grüßen")).toBeInTheDocument();
  });
});

describe("the cover letter", () => {
  it("reuses the resume's name and contact, fills the greeting and sign-off, and prints its own body", () => {
    const resume = normalizeResume({ info: { name: "Jane Doe", email: "jane@example.com" }, letter: { company: "Acme Inc.", body: "First **para**.\n\nSecond para." } });
    const { container } = render(<CoverLetter resume={resume} />);
    const sheet = within(container);
    expect(container.querySelector(".resume")).toHaveClass("letter");
    expect(sheet.getByRole("heading", { name: "Jane Doe" })).toBeInTheDocument();
    expect(sheet.getByText("jane@example.com")).toBeInTheDocument();
    expect(sheet.getByText("Acme Inc.")).toBeInTheDocument();
    expect(sheet.getByText("Dear Hiring Manager,")).toBeInTheDocument();
    expect(sheet.getByText("Kind regards,")).toBeInTheDocument();
    expect(container.querySelectorAll(".l-para")).toHaveLength(2);
    expect(sheet.getByText("para").tagName).toBe("STRONG");
  });
});
