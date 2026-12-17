import { expect, test } from "vitest";
import { EDITOR_URL, OLD_HOMES, SITE_URL, awayFromSite } from "./site";

test("the website link shows everywhere but the website itself", () => {
  expect(awayFromSite(new URL(SITE_URL))).toBe(false);
  expect(awayFromSite(new URL(`${SITE_URL}welcome/`))).toBe(false);
  expect(awayFromSite(new URL("https://gleamcv.pages.dev/"))).toBe(false);
  expect(awayFromSite(new URL("http://127.0.0.1:5123/"))).toBe(true);
  expect(awayFromSite(new URL("http://localhost:4173/shortlist-resume/"))).toBe(true);
});

test("the home is the Pages address, and no old address is the home", () => {
  expect(EDITOR_URL).toBe("https://gleamcv.pages.dev/");
  expect(SITE_URL).toBe("https://gleamcv.pages.dev/welcome/");
  for (const home of OLD_HOMES) {
    expect(new URL(home.origin).origin).toBe(home.origin);
    expect(home.path.startsWith("/") && home.path.endsWith("/")).toBe(true);
    expect(`${home.origin}${home.path}`).not.toBe(EDITOR_URL);
  }
});
