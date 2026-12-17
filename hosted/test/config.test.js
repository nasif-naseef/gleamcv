// The Worker's config is read by wrangler, not by the suites: check the rule wrangler enforces on run_worker_first.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

describe("wrangler.jsonc", () => {
  it("lists no run_worker_first rule that another rule already covers", () => {
    const text = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "");
    const rules = JSON.parse(text).assets.run_worker_first;
    const covers = (wide, narrow) => wide !== narrow && wide.endsWith("/*") && narrow.startsWith(wide.slice(0, -1));
    for (const rule of rules) expect(rules.filter((other) => covers(other, rule)), rule).toEqual([]);
    expect(rules).toEqual(expect.arrayContaining(["/mcp", "/mcp/*"]));
  });
});
