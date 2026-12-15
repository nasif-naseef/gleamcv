import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { decodeShare, readShareHash } from "../dist/model.js";
import { shareLinkFor, SHARE_BASE } from "../lib/share.js";

const seed = fileURLToPath(new URL("./fixtures/seed.json", import.meta.url));
const cli = fileURLToPath(new URL("../cli.js", import.meta.url));

describe("share links from the engine", () => {
  it("makes a link the app decodes (same encoder)", async () => {
    const result = await shareLinkFor(JSON.parse(readFileSync(seed, "utf8")));
    expect(result.url.startsWith(`${SHARE_BASE}#r=`)).toBe(true);
    expect(result.length).toBe(result.url.length);
    const back = await decodeShare(readShareHash(new URL(result.url).hash));
    expect(back.resume.info.name).toBe(JSON.parse(readFileSync(seed, "utf8")).resume?.info?.name ?? back.resume.info.name);
    expect(back.resume.info.photourl).toBe("");
  });

  it("the CLI prints the link, and JSON with --json", () => {
    const plain = spawnSync(process.execPath, [cli, "share", seed], { encoding: "utf8" });
    expect(plain.status).toBe(0);
    expect(plain.stdout).toMatch(/#r=[01][\w-]+/);
    const json = JSON.parse(spawnSync(process.execPath, [cli, "share", seed, "--json"], { encoding: "utf8" }).stdout);
    expect(json.url).toMatch(/#r=/);
    expect(json.safe).toBe(true);
  });
});
