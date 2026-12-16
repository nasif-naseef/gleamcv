import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { emptyResume } from "../../resume/model";
import ResumePreview from "./ResumePreview";

it("marks a Chinese name on an English page with its own language, and leaves a Latin name alone", () => {
  const r = emptyResume();
  r.info.name = "李明 Wei";
  r.info.userdesc = "Product manager with seven years of payments work.";
  r.theme.language = "en";
  const { container, rerender } = render(<ResumePreview resume={r} />);
  expect(container.querySelector(".resume")).toHaveAttribute("lang", "en");
  expect(container.querySelector(".r-name")).toHaveAttribute("lang", "zh-Hans");
  r.info.name = "Maya Okafor";
  rerender(<ResumePreview resume={{ ...r }} />);
  expect(container.querySelector(".r-name")).not.toHaveAttribute("lang");
});
