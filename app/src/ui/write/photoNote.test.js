import { describe, expect, it } from "vitest";
import { browserRegion, photoNote, regionOfTag } from "./photoNote";

describe("the photo note", () => {
  it("reads the region from the browser's languages", () => {
    expect(regionOfTag("en-US")).toBe("US");
    expect(regionOfTag("de-DE")).toBe("DE");
    expect(regionOfTag("fr")).toBeNull();
    expect(regionOfTag("not a tag")).toBeNull();
    expect(browserRegion(["fr", "en-GB"])).toBe("GB");
    expect(browserRegion([])).toBeNull();
  });

  it("says something specific only where there is an official source, and plain words elsewhere", () => {
    expect(photoNote("US").when).toMatch(/United States.*told not to ask/);
    expect(photoNote("DE").when).toMatch(/Germany.*your choice/);
    for (const region of ["GB", "CA", "FR", null]) expect(photoNote(region).when).toBe(photoNote("ZZ").when);
    expect(photoNote("ZZ").when).toMatch(/leave it off/);
  });

  it("never claims that applicant systems cannot read a photo, and uses no dashes", () => {
    for (const region of ["US", "DE", "GB"]) {
      const { when, how } = photoNote(region);
      expect(`${when} ${how}`).not.toMatch(/applicant|ATS|tracking|—|–/i);
    }
  });
});
