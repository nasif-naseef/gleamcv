import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { setting } from "../lib/env.js";
import { allowedRoots } from "../lib/guard.js";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

describe("the rename from Shortlist", () => {
  it("is the package gleamcv with the old command as a second name", () => {
    expect(pkg.name).toBe("gleamcv");
    expect(pkg.bin).toEqual({ gleamcv: "./cli.js", "shortlist-resume": "./cli.js" });
  });

  it("reads the old SHORTLIST_* settings when the new ones are not set", () => {
    for (const name of ["DIR", "OUT_DIR", "CHROME"]) {
      expect(setting(name, { [`SHORTLIST_${name}`]: "/old" })).toBe("/old");
      expect(setting(name, { [`SHORTLIST_${name}`]: "/old", [`GLEAMCV_${name}`]: "/new" })).toBe("/new");
      expect(setting(name, {})).toBeUndefined();
    }
  });

  it("allows the extra output folder named by the old setting", async () => {
    const before = process.env.SHORTLIST_OUT_DIR;
    delete process.env.GLEAMCV_OUT_DIR;
    process.env.SHORTLIST_OUT_DIR = "/tmp";
    try {
      expect((await allowedRoots(process.cwd())).length).toBe(2);
    } finally {
      if (before === undefined) delete process.env.SHORTLIST_OUT_DIR;
      else process.env.SHORTLIST_OUT_DIR = before;
    }
  });
});
