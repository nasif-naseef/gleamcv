// What the npm package holds: the licence texts that must travel with the code and the fonts.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const here = (p) => new URL(p, import.meta.url);

describe("the packed files", () => {
  const packed = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], { cwd: here(".."), encoding: "utf8" }))[0].files.map((f) => f.path);

  it("include the project licence and the fonts' licence texts", () => {
    expect(packed).toContain("LICENSE");
    expect(packed).toContain("dist/app/licenses.txt");
    const text = readFileSync(here("../dist/app/licenses.txt"), "utf8");
    expect(text).toMatch(/SIL Open Font License/);
    expect(text).toMatch(/Geist/);
    expect(readFileSync(here("../LICENSE"), "utf8")).toMatch(/MIT License/);
  });
});
