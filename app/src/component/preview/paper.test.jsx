import { describe, expect, it } from "vitest";
import { PAPERS } from "../../resume/paper";
import { pageContent, printContent } from "./Paper";

describe("how tall a page of content is", () => {
  it("is rounded up to a whole pixel for the measuring box, as the printer does", () => {
    // Found by printing rows of 1px: A4 holds 1032 of them and Letter 966.
    expect(printContent(PAPERS.a4)).toBe(1032);
    expect(printContent(PAPERS.letter)).toBe(966);
    for (const paper of Object.values(PAPERS)) expect(printContent(paper) - pageContent(paper)).toBeLessThan(1);
  });
});
