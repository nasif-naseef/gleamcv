import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";

const cli = new URL("../cli.js", import.meta.url).pathname;
const seed = new URL("./fixtures/seed.json", import.meta.url).pathname;
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });

describe("shortlist-resume CLI", () => {
  it("prints help and the version", () => {
    expect(run("--help").status).toBe(0);
    expect(run("--help").stdout).toMatch(/validate <resume.json>/);
    expect(run("--version").stdout.trim()).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("exits 2 on usage mistakes", () => {
    expect(run().status).toBe(2);
    expect(run("fly").status).toBe(2);
    expect(run("fly").stderr).toMatch(/Unknown command "fly"/);
    expect(run("validate").stderr).toMatch(/needs a file/);
    expect(run("validate", seed, "extra").status).toBe(2);
    expect(run("validate", seed, "--nope").status).toBe(2);
    expect(run("validate", seed, "--no-source").stderr).toMatch(/--no-source is for render only/);
    expect(run("--help").stdout).toMatch(/--no-source/);
    expect(run("render", seed, "--paper", "legal").stderr).toMatch(/--paper must be a4 or letter/);
    expect(run("validate", seed, "--paper", "letter").stderr).toMatch(/--paper is for pages, fit, render and check/);
  });

  it("validates a file, for people and for agents (--json)", () => {
    const human = run("validate", seed);
    expect(human.status).toBe(0);
    expect(human.stdout).toMatch(/valid resume .*Jane Doe/);
    const json = JSON.parse(run("validate", seed, "--json").stdout);
    expect(json).toMatchObject({ ok: true, person: "Jane Doe", changes: [] });
    expect(json.resume).toBeUndefined(); // the summary, not the whole file
  });

  it("prints the format guide and the examples", () => {
    expect(run("format").stdout).toMatch(/^# The Shortlist resume file/);
    expect(JSON.parse(run("format", "--json").stdout).mode.options).toHaveProperty("developer");
    expect(JSON.parse(run("example", "developer").stdout).resume.mode).toBe("developer");
    expect(run("example", "astronaut").status).toBe(1);
    expect(run("format", "extra").status).toBe(2);
  });

  it("exits 1 with a readable error for a bad file", () => {
    const result = run("validate", "/no/such.json");
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/No such file/);
    expect(JSON.parse(run("validate", "/no/such.json", "--json").stdout)).toMatchObject({ ok: false });
  });

  it("checks a resume: faults, hints and what is fine, with no score, exit 1 when something needs fixing", async () => {
    const { mkdtempSync, writeFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const file = `${mkdtempSync(`${tmpdir()}/check-`)}/r.json`;
    writeFileSync(file, JSON.stringify({ info: { name: "Ada", email: "ada@example.com", linkedin: "linkedin.com" }, experience: [{ postname: "Engineer", company: "X", from: "2020", to: "2021", expdesc: "Responsible for the build." }] }));
    const result = run("check", file, "--pages", "1");
    expect(result.status).toBe(1);
    expect(result.stdout).toMatch(/to fix first/);
    expect(result.stdout).toMatch(/LinkedIn link will not open/);
    expect(result.stdout).toMatch(/Could be stronger/);
    const json = JSON.parse(run("check", file, "--pages", "1", "--json").stdout);
    expect(json.faults[0].where).toMatchObject({ section: "info" });
    expect(Object.keys(json).sort()).toEqual(["faults", "file", "fine", "hints", "pages"]);
    const clean = run("check", seed, "--pages", "1");
    expect(clean.stdout).toMatch(/Good to go/);
  });

  it("matches a job ad against a resume, listing what it has and lacks", async () => {
    const { mkdtempSync, writeFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const ad = `${mkdtempSync(`${tmpdir()}/ad-`)}/ad.txt`;
    writeFileSync(ad, "We use Kafka and Zorblax daily. Kafka matters. Kafka!");
    const result = JSON.parse(run("match", seed, ad, "--json").stdout);
    const status = Object.fromEntries(result.terms.map((t) => [t.term, t.found]));
    expect(status.Zorblax).toBe(false);
    expect(result.total).toBe(result.terms.length);
    expect(run("match", seed).status).toBe(2);
  });

  it("exports plain text and Word", async () => {
    const { mkdtempSync, readFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const text = run("export", seed, "--format", "text");
    expect(text.status).toBe(0);
    expect(text.stdout).toMatch(/^Jane Doe\n/);
    const out = `${mkdtempSync(`${tmpdir()}/export-`)}/cv.docx`;
    const word = run("export", seed, "--format", "docx", "--out", out);
    expect(word.status).toBe(0);
    expect(readFileSync(out).subarray(0, 2).toString()).toBe("PK");
    // The format follows --out when --format is left out.
    const txt = out.replace(/docx$/, "txt");
    expect(run("export", seed, "--out", txt).status).toBe(0);
    expect(readFileSync(txt, "utf8")).toMatch(/^Jane Doe\n/);
    expect(run("export", seed, "--format", "docx").stderr).toMatch(/needs --out/);
    expect(run("export", seed, "--format", "pdf").status).toBe(2);
    expect(run("export", seed, "--format", "text", "--out", out).stderr).toMatch(/must be written to a \.txt file/);
  });

  it("writes only the kind of file a command makes", () => {
    const render = run("render", seed, "--out", "/tmp/shortlist-should-not-exist.sh");
    expect(render.status).toBe(1);
    expect(render.stderr).toMatch(/must be written to a \.pdf file/);
    const exported = run("export", seed, "--format", "jsonresume", "--out", "/tmp/shortlist-should-not-exist.txt");
    expect(exported.status).toBe(1);
    expect(exported.stderr).toMatch(/must be written to a \.json file/);
    expect(run("export", seed, "--out", "/tmp/shortlist-should-not-exist.sh").status).toBe(1);
  });
});
