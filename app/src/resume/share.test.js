import { describe, expect, it } from "vitest";
import { emptyResume } from "./model";
import { SHARE_MAX_PAYLOAD, SHARE_SAFE_LENGTH, ShareError, decodeShare, encodeShare, readShareHash, shareLink } from "./share";

const sample = () => {
  const r = emptyResume();
  r.info.name = "Ada Lovelace";
  r.info.userdesc = "Analyst. ".repeat(20);
  r.info.photourl = "data:image/png;base64," + "A".repeat(5000);
  return r;
};

describe("share links", () => {
  it("counts the items the size limits cut, and none when nothing is cut", async () => {
    const r = sample();
    expect((await decodeShare(await encodeShare({ resume: r }))).dropped).toBe(0);
    const raw = JSON.stringify({ ...r, skills: Array.from({ length: 400 }, (_, i) => `Skill ${i}`) });
    const payload = "0" + btoa(String.fromCharCode(...new TextEncoder().encode(raw))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    expect((await decodeShare(payload)).dropped).toBeGreaterThan(0);
  });

  it("does not call a field cut when only its trailing blank line went", async () => {
    const raw = JSON.stringify({ ...sample(), experience: [{ postname: "Dev", expdesc: "a\n".repeat(100) }] });
    const shared = await decodeShare("0" + btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""));
    expect(shared.dropped).toBe(0);
  });

  it("says so when earlier roles were cut", async () => {
    const job = { postname: "Dev", roles: Array.from({ length: 30 }, (_, i) => ({ title: `R${i}` })) };
    const raw = JSON.stringify({ ...sample(), experience: Array.from({ length: 100 }, () => job) });
    const shared = await decodeShare("0" + btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""));
    expect(shared.dropped).toBeGreaterThan(0);
  });

  it("says so when lines were cut from a field", async () => {
    const r = sample();
    const raw = JSON.stringify({ ...r, experience: [{ postname: "Dev", expdesc: "a\n".repeat(5000) }] });
    const payload = "0" + btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const shared = await decodeShare(payload);
    expect(shared.dropped).toBeGreaterThan(0);
    expect(shared.resume.experience[0].expdesc.split("\n").length).toBeLessThan(500);
  });

  it("round-trips a resume through the fragment, without the photo by default", async () => {
    const payload = await encodeShare({ resume: sample(), name: "Mine" });
    expect(payload).toMatch(/^[01][A-Za-z0-9_-]+$/);
    const back = await decodeShare(payload);
    expect(back.name).toBe("Mine");
    expect(back.resume.info.name).toBe("Ada Lovelace");
    expect(back.resume.info.photourl).toBe("");
  });

  it("keeps the photo when asked", async () => {
    const back = await decodeShare(await encodeShare({ resume: sample(), name: "" }, { photo: true }));
    expect(back.resume.info.photourl).toMatch(/^data:image\/png/);
  });

  it("compresses when the platform can", async () => {
    const payload = await encodeShare({ resume: sample(), name: "" });
    expect(payload[0]).toBe("1");
    expect(payload.length).toBeLessThan(JSON.stringify(sample()).length);
  });

  it("still works uncompressed (the fallback)", async () => {
    const payload = await encodeShare({ resume: sample(), name: "x" }, { compress: false });
    expect(payload[0]).toBe("0");
    expect((await decodeShare(payload)).resume.info.name).toBe("Ada Lovelace");
  });

  it("builds and reads the #r= fragment", () => {
    expect(shareLink("https://x.test/app/#old", "1abc")).toBe("https://x.test/app/#r=1abc");
    expect(readShareHash("#r=1abc")).toBe("1abc");
    expect(readShareHash("#other")).toBe(null);
    expect(readShareHash("")).toBe(null);
  });

  it("refuses oversized input before decoding it", async () => {
    await expect(decodeShare("1" + "A".repeat(SHARE_MAX_PAYLOAD + 1))).rejects.toThrow(ShareError);
    expect(SHARE_SAFE_LENGTH).toBe(8000);
  });

  it("refuses a zip bomb (too large once decompressed)", async () => {
    const huge = { format: "shortlist", version: 1, name: "", resume: { info: { name: "x", userdesc: "a".repeat(3_000_000) } } };
    const payload = await encodeShare(huge, { raw: true });
    expect(payload.length).toBeLessThan(SHARE_MAX_PAYLOAD);
    await expect(decodeShare(payload)).rejects.toThrow(/too large/);
  });

  it("rejects malformed links with a plain message", async () => {
    for (const bad of ["", "2abc", "1!!!", "1AAAA", "0" + btoa("not json").replace(/=/g, ""), "0" + btoa("[1]").replace(/=/g, "")]) {
      await expect(decodeShare(bad)).rejects.toThrow(ShareError);
    }
  });

  it("runs every resume through the normaliser (unknown fields dropped; links are made safe when rendered)", async () => {
    const r = sample();
    r.info.portfolio = "javascript:alert(1)";
    r.evil = "<script>";
    const back = await decodeShare(await encodeShare({ format: "shortlist", version: 1, name: "", resume: r }, { raw: true }));
    expect(JSON.stringify(back.resume)).not.toMatch(/<script>/);
  });
});
