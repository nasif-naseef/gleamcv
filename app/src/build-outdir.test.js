// @vitest-environment node
// A build into another folder (`vite build --outDir ...`) writes its service worker, licences and checks
// there, and leaves the repository's own build/ alone.
import { afterAll, describe, expect, it } from "vitest";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root = fileURLToPath(new URL("../../", import.meta.url));
const out = mkdtempSync(join(tmpdir(), "gleamcv-outdir-"));
afterAll(() => rmSync(out, { recursive: true, force: true }));

describe("a build into another folder", () => {
  it("holds its own sw.js, with its own files in it, and does not touch build/sw.js", async () => {
    const own = join(root, "build", "sw.js");
    const before = existsSync(own) ? statSync(own).mtimeMs : null;
    await build({ configFile: join(root, "vite.config.js"), logLevel: "silent", build: { outDir: out, emptyOutDir: true } });
    const worker = readFileSync(join(out, "sw.js"), "utf8");
    expect(worker).toContain("assets/");
    expect(existsSync(join(out, "licenses.txt"))).toBe(true);
    expect(existsSync(own) ? statSync(own).mtimeMs : null).toBe(before);
  }, 120_000);
});
