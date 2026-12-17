// The landing and privacy pages say what is true, point at the one home, and stay small.
import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { EDITOR_URL, LANDING_ORIGIN } from "../src/site";

const here = (path) => resolve(__dirname, path);
const read = (path) => readFileSync(here(path), "utf8");
const landing = read("index.html");
const privacy = read("privacy.html");
const terms = read("terms.html");
const words = (html) =>
  html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/g, " ")
    .split(/\s+/)
    .filter(Boolean);

describe("the landing page", () => {
  it("is about five parts, under about 600 words, with the promised headline", () => {
    expect((landing.match(/<section class="(?:act|part)/g) || []).length).toBeLessThanOrEqual(5);
    expect(words(landing.slice(landing.indexOf("<body"))).length).toBeLessThan(600);
    expect(landing).toContain("Your resume,<br>in its best light");
    for (const label of ["Templates", "Connect AI", "Privacy"]) expect(landing).toContain(`>${label}</a>`);
  });

  it("sends every Start link to the editor's Start screen, and the AI guide to Connect AI", () => {
    const starts = [...landing.matchAll(/<a [^>]*class="btn[^"]*"[^>]*href="([^"]+)"/g)].map((m) => m[1]);
    expect(starts.length).toBeGreaterThan(2);
    expect(starts.filter((href) => href !== "../?start")).toEqual(["../?connect"]);
  });

  it("is light: no framework, text before the picture, scripts are files", () => {
    expect(landing).not.toMatch(/\bon[a-z]+=["']/i);
    expect(landing.match(/<script\b[^>]*>/g).filter((tag) => !/src=|ld\+json/.test(tag))).toEqual([]);
    expect(landing).not.toMatch(/react|jquery|vue/i);
    expect(landing).toContain('<script src="early.js"></script>');
  });

  it("makes its template row from the pictures the row script wrote", () => {
    const pictures = [...landing.matchAll(/<img src="\.\/templates\/([a-z0-9-]+)\.webp"/g)].map((m) => m[1]);
    expect(pictures.length).toBeGreaterThanOrEqual(6);
    for (const id of pictures) expect(statSync(here(`templates/${id}.webp`)).size).toBeLessThan(40_000);
    expect(landing).toMatch(/<div class="row" id="row"[^>]* data-base="#[0-9a-f]{6}"/);
  });
});

describe("what the pages say about storage", () => {
  const text = (html) => words(html).join(" ");
  it("never claims nothing leaves, and names the live AI session's copy and its 30 minutes", () => {
    for (const html of [landing, privacy]) {
      expect(text(html)).not.toMatch(/nothing leaves|no server|stores nothing|nothing is sent|never leaves/i);
      expect(text(html)).toMatch(/30 minutes/);
    }
    expect(text(privacy)).toMatch(/A copy stays at the old address/);
  });
});

describe("one home", () => {
  const home = EDITOR_URL.replace(/\/$/, "");
  it("points canonical links, the share image and the sitemap at the Cloudflare address", () => {
    for (const html of [landing, privacy, terms, read("../index.html")]) expect(html).toMatch(new RegExp(`<link rel="canonical" href="${home}/`));
    for (const html of [landing, read("../index.html")]) {
      expect(html).toContain(`content="${home}/welcome/share.jpg"`);
      expect(html).not.toContain(LANDING_ORIGIN);
    }
    expect(read("../public/sitemap.xml")).toContain(`${home}/welcome/privacy`);
    expect(read("../public/robots.txt")).toContain(`Sitemap: ${home}/sitemap.xml`);
    expect(existsSync(here("../public/welcome/share.jpg"))).toBe(true);
    expect(statSync(here("../public/welcome/share.jpg")).size).toBeLessThan(120_000);
  });

  it("describes the app in structured data that claims nothing it cannot back", () => {
    const block = landing.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
    const data = JSON.parse(block);
    expect(data["@type"]).toBe("WebApplication");
    expect(data.offers.price).toBe("0");
    for (const key of ["aggregateRating", "review", "reviewCount", "ratingValue", "award"]) expect(block).not.toContain(key);
  });

  it("has a manifest that opens the Start screen", () => {
    const manifest = JSON.parse(read("../public/manifest.json"));
    expect(manifest.start_url).toBe("./?start");
    expect(manifest.icons.length).toBeGreaterThan(2);
  });
});

// These pages are plain HTML, so the logo is written out again here; it once kept an older drawing.
it("draws the same logo as the editor", () => {
  const bars = (text) => [...text.matchAll(/<rect [^>]*?x="(\d+)" y="(\d+)" width="(\d+)"/g)].map((m) => m.slice(1).join(" "));
  const mark = bars(read("../src/ui/Mark.jsx"));
  expect(mark).toHaveLength(3);
  for (const html of [landing, privacy, terms]) expect(bars(html)).toEqual(mark);
});
