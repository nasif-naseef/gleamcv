import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { emptyResume } from "../../resume/model";
import ResumePreview from "./ResumePreview";
import CoverLetter from "./CoverLetter";

const resume = (language) => {
  const r = emptyResume();
  r.info.name = "سارة أحمد";
  r.info.email = "sara@example.com";
  r.theme.language = language;
  r.letter.body = "نص الرسالة";
  return r;
};

describe("page direction", () => {
  it("prints Arabic right to left, with its language and fallback font, on the resume and the letter", () => {
    for (const View of [ResumePreview, CoverLetter]) {
      const { container, unmount } = render(<View resume={resume("ar")} />);
      const sheet = container.querySelector(".resume");
      expect(sheet).toHaveAttribute("dir", "rtl");
      expect(sheet).toHaveAttribute("lang", "ar");
      expect(sheet.style.fontFamily).toContain("Tajawal");
      unmount();
    }
  });

  it("keeps left-to-right languages left to right", () => {
    const { container } = render(<ResumePreview resume={resume("de")} />);
    expect(container.querySelector(".resume")).toHaveAttribute("dir", "ltr");
  });

  // An English line on an Arabic page must keep its full stop at its end, on
  // the page and in the PDF's text: each piece of typed text takes its own
  // direction (.r-text, unicode-bidi: plaintext on right-to-left pages).
  it("lets each piece of typed text take its own direction", () => {
    const r = resume("ar");
    r.info.userdesc = "Mechanical engineer.";
    r.experience = [{ ...r.experience[0], postname: "Engineer (part-time)", company: "Acme", expdesc: "Built the billing service.\nقادت فريقًا." }];
    r.projects = [{ name: "tracelite", link: "", tech: "Go", desc: "A tracer." }];
    r.achievements = ["Won the hackathon."];
    r.skills = ["C++"];
    const { container } = render(<ResumePreview resume={r} />);
    const texts = [...container.querySelectorAll(".r-text")].map((el) => el.textContent);
    for (const text of ["Mechanical engineer.", "Engineer (part-time)", "Acme", "Built the billing service.", "قادت فريقًا.", "A tracer.", "Won the hackathon.", "C++"]) {
      expect(texts).toContain(text);
    }
    const letter = render(<CoverLetter resume={r} />).container;
    expect([...letter.querySelectorAll(".l-para .r-text")].map((el) => el.textContent)).toEqual(["نص الرسالة"]);
  });

  it("isolates emails, phone numbers and links so they read left to right", () => {
    const { container } = render(<ResumePreview resume={resume("ar")} />);
    expect(container.querySelector(".r-contacts a bdi")).toHaveAttribute("dir", "ltr");
  });
});

describe("editor fields", () => {
  it("let each field follow the direction of what is typed into it", async () => {
    const { default: Field } = await import("../editor/Field");
    const { getByLabelText } = render(
      <>
        <Field label="Name" value="" onChange={() => {}} />
        <Field label="Summary" value="" onChange={() => {}} multiline />
      </>,
    );
    expect(getByLabelText("Name")).toHaveAttribute("dir", "auto");
    expect(getByLabelText("Summary")).toHaveAttribute("dir", "auto");
  });
});

describe("entries typed without a title", () => {
  it("print under the company, skip a blank card and keep a minus sign", () => {
    const r = emptyResume();
    r.info.name = "Ada";
    r.experience = [
      { postname: "", company: "Acme", from: "2020", to: "2022", expdesc: "-30% load time" },
      { postname: "", company: "", from: "", to: "", expdesc: "" },
    ];
    const { container } = render(<ResumePreview resume={r} />);
    const titles = [...container.querySelectorAll(".r-section .r-item-title")].map((h) => h.textContent);
    expect(titles).toEqual(["Acme"]);
    expect(container.querySelectorAll(".r-org")).toHaveLength(0);
    expect(container.querySelector(".r-bullets li").textContent).toContain("-30% load time");
  });
});
