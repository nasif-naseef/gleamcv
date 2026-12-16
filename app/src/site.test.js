import { expect, test } from "vitest";
import { SITE_URL, awayFromSite } from "./site";

test("the website link shows everywhere but the website itself", () => {
  expect(awayFromSite(new URL(SITE_URL))).toBe(false);
  expect(awayFromSite(new URL(`${SITE_URL}welcome/`))).toBe(false);
  expect(awayFromSite(new URL("https://shortlist-resume-mcp.example.workers.dev/"))).toBe(false);
  expect(awayFromSite(new URL("http://127.0.0.1:5123/"))).toBe(true);
  expect(awayFromSite(new URL("http://localhost:4173/shortlist-resume/"))).toBe(true);
});
