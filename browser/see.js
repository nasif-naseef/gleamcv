// Assertions that wait for the page to get there (they poll up to fifteen seconds), so no test pauses.
import { expect } from "vitest";

const within = { timeout: 15_000, interval: 50 };
export const see = {
  text: (locator, text) => expect.poll(() => locator.innerText(), within).toContain(text),
  noText: (locator, text) => expect.poll(() => locator.innerText(), within).not.toContain(text),
  equals: (locator, text) => expect.poll(async () => (await locator.innerText()).trim(), within).toBe(text),
  value: (locator, value) => expect.poll(() => locator.inputValue(), within).toBe(value),
  visible: (locator) => expect.poll(() => locator.first().isVisible(), within).toBe(true),
  hidden: (locator) => expect.poll(() => locator.first().isVisible(), within).toBe(false),
  count: (locator, n) => expect.poll(() => locator.count(), within).toBe(n),
  url: (page, pattern) => expect.poll(() => page.url(), within).toMatch(pattern),
  that: (fn, expected) => expect.poll(fn, within).toEqual(expected),
};
