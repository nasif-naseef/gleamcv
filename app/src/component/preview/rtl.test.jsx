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
      expect(sheet.style.fontFamily).toContain("Noto Sans Arabic Variable");
      unmount();
    }
  });

  it("keeps left-to-right languages left to right", () => {
    const { container } = render(<ResumePreview resume={resume("de")} />);
    expect(container.querySelector(".resume")).toHaveAttribute("dir", "ltr");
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
