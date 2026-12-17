// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { SITES, mismatches, setEverywhere } from "../../scripts/version.js";

const root = new URL("../../", import.meta.url);
const real = (file) => readFileSync(new URL(file, root), "utf8");

// A copy of every file in memory, so a test can change one without touching the repository.
const copy = () => {
  const files = new Map(SITES.map((site) => [site.file, real(site.file)]));
  return { files, read: (file) => files.get(file), write: (file, text) => files.set(file, text) };
};

describe("one version everywhere (scripts/version.js)", () => {
  it("finds every place saying the same thing in the repository", () => {
    expect(mismatches(real)).toEqual([]);
  });

  it("names the file when one place is behind", () => {
    for (const site of SITES) {
      const { files, read } = copy();
      files.set(site.file, files.get(site.file).replace(/\d+\.\d+\.\d+/, "0.0.1"));
      const problems = mismatches(read);
      expect(problems.join("\n"), site.file).toContain(site.file);
    }
  });

  it("names a pinned npx version that drifted", () => {
    const { files, read } = copy();
    files.set("plugin/.mcp.json", files.get("plugin/.mcp.json").replace(/gleamcv@[\d.]+/, "gleamcv@0.0.1"));
    expect(mismatches(read)).toEqual([expect.stringContaining("plugin/.mcp.json")]);
  });

  it("sets every place, and only the version", () => {
    const { files, read, write } = copy();
    const before = new Map(files);
    const current = JSON.parse(read("engine/package.json")).version;
    setEverywhere(read, write, "9.8.7");
    expect(mismatches(read)).toEqual([]);
    for (const [file, text] of files) {
      expect(text, file).toContain("9.8.7");
      // Put the old number back and the file is what it was: nothing else moved.
      expect(text.replace(/9\.8\.7/g, current), file).toBe(before.get(file));
    }
  });

  it("refuses something that is not a version", () => {
    const { read, write } = copy();
    expect(() => setEverywhere(read, write, "latest")).toThrow(/not a version/);
  });
});
