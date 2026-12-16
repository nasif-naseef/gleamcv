// @vitest-environment node
// The old GitHub Pages address after the repository is renamed: the layout a user
// site would serve (scripts/old-pages-site.js).
import { mkdtempSync, mkdirSync, readFileSync, existsSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { layOut } from "../../scripts/old-pages-site.js";
import { OLD_HOMES } from "./site";

const dirs = [];
const scratch = () => {
  const dir = mkdtempSync(join(tmpdir(), "ops-"));
  dirs.push(dir);
  return dir;
};
afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function fakeForwarder() {
  const dir = scratch();
  mkdirSync(join(dir, "welcome"));
  for (const file of ["index.html", "404.html", "sw.js", "welcome/index.html"]) writeFileSync(join(dir, file), `<p>${file}</p>`);
  return dir;
}

describe("the old Pages address as a user site", () => {
  it("serves the forwarder at the folder the old address used, with the forwarder's 404 at the root", () => {
    const out = layOut(join(scratch(), "site"), fakeForwarder());
    const folder = OLD_HOMES[0].path.replaceAll("/", "");
    expect(existsSync(join(out, folder, "index.html"))).toBe(true);
    expect(existsSync(join(out, folder, "welcome", "index.html"))).toBe(true);
    expect(existsSync(join(out, folder, "sw.js"))).toBe(true); // the kill switch keeps its address
    expect(readFileSync(join(out, "404.html"), "utf8")).toBe("<p>404.html</p>");
    expect(existsSync(join(out, ".nojekyll"))).toBe(true);
    expect(readFileSync(join(out, "index.html"), "utf8")).toContain("https://gleamcv.pages.dev/");
  });

  it("refuses to lay out a folder that is not the forwarding build", () => {
    expect(() => layOut(join(scratch(), "site"), scratch())).toThrow(/npm run build:forward/);
  });
});
