// @vitest-environment node
// The web skill's link builder (web/skills/shortlist-resume/scripts/share_link.py)
// must make links that this app's real decoder opens. Python runs in the test,
// so a change to either side that breaks links fails here.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { decodeShare, encodeShare, readShareHash } from "./share";

const script = fileURLToPath(new URL("../../../web/skills/shortlist-resume/scripts/share_link.py", import.meta.url));
const hasPython = (() => {
  try {
    execFileSync("python3", ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();
// CI always has python3; only a local machine without it may skip.
const pyIt = hasPython || process.env.CI ? it : it.skip;

const dir = mkdtempSync(join(tmpdir(), "shortlist-py-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const resume = () => ({
  mode: "professional",
  info: {
    name: "Zoë Ñúñez-Øberg",
    subtitle: "Ingénieure logiciel · 日本語チーム",
    userdesc: "Built **payments** in München and 東京 🚀. Quotes \"here\", a backslash \\ and a tab\tend.\nSecond line with a line separator.",
    email: "zoe@example.com",
    photourl: "data:image/png;base64," + "A".repeat(4000),
  },
  experience: [{ postname: "Développeuse", company: "Café Ünïcode", from: "Mär 2021", to: "Present", expdesc: "Cut p99 from 900 ms to 120 ms\nLed 3 people" }],
  skills: ["Go", "Ελληνικά", "Kafka"],
  theme: { language: "fr" },
});

// Base64 that doesn't compress, like a real photo: a fixed pseudo-random sequence.
function noise(length) {
  let seed = 42;
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  return Array.from({ length }, () => chars[(seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) >>> 26]).join("");
}

function run(input, args = []) {
  const file = join(dir, `in-${Math.random().toString(36).slice(2)}.json`);
  writeFileSync(file, typeof input === "string" ? input : JSON.stringify(input, null, 2), "utf8");
  return execFileSync("python3", ["-I", script, file, "--base", "https://x.test/app/", ...args], { encoding: "utf8" });
}

describe("share_link.py makes links the app opens", () => {
  pyIt("deflates by default, and the app decodes non-ASCII text exactly", async () => {
    const url = run({ format: "shortlist", version: 1, name: "Zoë's CV", resume: resume() }).trim();
    expect(url.startsWith("https://x.test/app/#r=1")).toBe(true);
    const back = await decodeShare(readShareHash(new URL(url).hash));
    expect(back.name).toBe("Zoë's CV");
    expect(back.resume.info.name).toBe("Zoë Ñúñez-Øberg");
    expect(back.resume.info.subtitle).toBe("Ingénieure logiciel · 日本語チーム");
    expect(back.resume.info.userdesc).toBe(resume().info.userdesc);
    expect(back.resume.experience[0].company).toBe("Café Ünïcode");
    expect(back.resume.skills).toEqual(["Go", "Ελληνικά", "Kafka"]);
    expect(back.resume.theme.language).toBe("fr");
    expect(back.resume.info.photourl).toBe("");
  });

  pyIt("without compression, writes exactly the payload the app's own encoder writes", async () => {
    const payload = { format: "shortlist", version: 1, name: "Zoë", resume: { ...resume(), info: { ...resume().info, photourl: "" } } };
    const url = run(payload, ["--plain"]).trim();
    const fragment = readShareHash(new URL(url).hash);
    expect(fragment).toBe(await encodeShare(payload, { raw: true, compress: false }));
    expect((await decodeShare(fragment)).resume.info.name).toBe("Zoë Ñúñez-Øberg");
  });

  pyIt("takes a bare resume object and a name, and keeps the photo only when asked", async () => {
    const plain = await decodeShare(readShareHash(new URL(run(resume(), ["--name", "Mine"]).trim()).hash));
    expect(plain.name).toBe("Mine");
    expect(plain.resume.info.photourl).toBe("");
    const withPhoto = await decodeShare(readShareHash(new URL(run(resume(), ["--photo"]).trim()).hash));
    expect(withPhoto.resume.info.photourl).toMatch(/^data:image\/png;base64,A+$/);
  });

  pyIt("reports length and safety as JSON, and warns past 8,000 characters", () => {
    const small = JSON.parse(run(resume(), ["--json"]));
    expect(small).toMatchObject({ safe: true, compressed: true });
    expect(small.length).toBe(small.url.length);
    const big = { ...resume(), info: { ...resume().info, photourl: "data:image/jpeg;base64," + noise(12000) } };
    const report = JSON.parse(run(big, ["--json", "--photo"]));
    expect(report.safe).toBe(false);
    expect(report.warning).toMatch(/8,000/);
  });

  pyIt("refuses input that isn't a resume, with a plain message", () => {
    expect(() => run("[1, 2]")).toThrow(/resume/);
    expect(() => run("{ not json")).toThrow(/JSON/);
  });
});
