// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const json = (path) => JSON.parse(read(path));
const MINIMUM = "22.13.0";

describe("one minimum Node version", () => {
  it("is the same in the app, the engine and the Desktop bundle", () => {
    expect(json("package.json").engines.node).toBe(`>=${MINIMUM}`);
    expect(json("engine/package.json").engines.node).toBe(`>=${MINIMUM}`);
    expect(json("engine/manifest.json").compatibility.runtimes.node).toBe(`>=${MINIMUM}`);
  });

  it("is what the PDF reader needs, so it cannot be set lower than its own", () => {
    const [, major, minor] = MINIMUM.match(/^(\d+)\.(\d+)/).map(Number);
    const lock = json("package-lock.json").packages["node_modules/pdfjs-dist"].engines.node;
    // e.g. ">=22.13.0 || >=24": the lowest range's floor is the minimum.
    expect(lock.split("||").map((range) => range.trim())).toContain(`>=${major}.${minor}.0`);
  });

  it("README names the Node 22 floor that the locked test and build tools ask for", () => {
    // The oldest Node 22 each package's range allows, e.g. "^22.22.2 || ^24.15.0" gives 22.22.2.
    const floors = [];
    for (const [name, pkg] of Object.entries(json("package-lock.json").packages)) {
      if (!pkg.engines?.node || pkg.optional) continue;
      for (const range of pkg.engines.node.split("||").map((part) => part.trim())) {
        const match = range.match(/^(?:\^|>=\s*)22(?:\.(\d+))?(?:\.(\d+))?$/);
        if (match) floors.push([Number(match[1] ?? 0), Number(match[2] ?? 0), name]);
      }
    }
    floors.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    const [minor, patch] = floors[0];
    expect(read("README.md")).toContain(`use Node.js 22.${minor}.${patch} or newer`);
  });

  it("is written in the README, and CI runs it", () => {
    expect(read("README.md")).toContain("Node.js 22.13 or newer");
    const ci = read(".github/workflows/ci.yml");
    expect(ci).toContain(`"${MINIMUM}"`);
    expect(ci).toMatch(/node-version: \$\{\{ matrix\.node \}\}/);
  });
});
