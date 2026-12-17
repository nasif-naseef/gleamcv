// @vitest-environment node
import { describe, expect, it } from "vitest";
import { KINDS, PAGES, gzipBytes, limitsFrom, overLimits } from "../../scripts/check-size.mjs";
import { readFileSync } from "node:fs";

const sizes = { script: 1000, style: 200, font: 5000 };
const measured = { start: sizes, editor: sizes, landing: sizes };

describe("first-load size check", () => {
  it("sets each limit to the measured size plus 5%, rounded up", () => {
    expect(limitsFrom(measured).editor).toEqual({ script: 1050, style: 210, font: 5250 });
  });

  it("passes at the limit and names the page, the kind and the excess when over", () => {
    const limits = limitsFrom(measured);
    expect(overLimits(measured, limits)).toEqual([]);
    const fatter = { ...measured, landing: { ...sizes, font: 5251 } };
    const problems = overLimits(fatter, limits);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/landing's first-load font is 5251 bytes gzipped, over its limit of 5250 \(1 more\)/);
  });

  it("fails when a limit is missing, so a new page cannot slip through", () => {
    const limits = limitsFrom(measured);
    delete limits.landing.font;
    expect(overLimits(measured, limits)[0]).toMatch(/No limit for the landing's font/);
  });

  it("keeps a limit for every page and kind in the limits file", () => {
    const limits = JSON.parse(readFileSync(new URL("../../scripts/size-limits.json", import.meta.url), "utf8"));
    for (const page of Object.keys(PAGES)) for (const kind of KINDS) expect(limits[page][kind]).toBeGreaterThan(0);
  });

  it("counts gzip bytes at one fixed level, whatever the server does", () => {
    expect(gzipBytes(Buffer.from("a".repeat(1000)))).toBeLessThan(40);
  });
});
