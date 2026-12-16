// @vitest-environment node
import { describe, expect, it } from "vitest";
import { releaseNotes } from "../../scripts/release-notes.js";

const changelog = `# Changelog

## Unreleased

### Web app
- Not out yet.

## 0.1.2 (2026-12-16)

Two-page resumes print cleanly.

Update if you print from the command line.

### Web app
- A long technical entry.

## 0.1.1 (2026-12-15)

### Web app
- An older entry.
`;

describe("release notes", () => {
  it("are the summary at the top of the version's section, with a link to the rest", () => {
    expect(releaseNotes(changelog, "0.1.2")).toBe(
      "Two-page resumes print cleanly.\n\nUpdate if you print from the command line.\n\n" +
        "[Everything that changed](https://github.com/nasif-naseef/shortlist-resume/blob/shortlist-resume-v0.1.2/CHANGELOG.md)\n",
    );
  });

  it("stop the release when the summary or the section is missing", () => {
    expect(() => releaseNotes(changelog, "0.1.1")).toThrow(/no summary/);
    expect(() => releaseNotes(changelog, "0.1")).toThrow(/no "## 0.1" section/);
    expect(() => releaseNotes(changelog, "0.2.0")).toThrow(/no "## 0.2.0" section/);
  });
});
