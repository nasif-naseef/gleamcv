import { defineConfig } from "vitest/config";

// The browser tests: the built site (build/) in the installed Chrome. `npm run test:browser`.
// Each file starts its own Chrome and local server; two files run at a time to keep memory low.
export default defineConfig({
  test: {
    environment: "node",
    include: ["browser/**/*.test.js"],
    testTimeout: 60_000,
    hookTimeout: 60_000,
    maxWorkers: 2,
    // A test that fails must show its own failure, not a second run's.
    retry: 0,
    // Every expect.poll waits for the page to get there: up to 15 seconds, checking every 50 ms. Never a fixed pause.
    expect: { poll: { timeout: 15_000, interval: 50 } },
  },
});
