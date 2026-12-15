import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// The same alias as wrangler.jsonc: the engine's ../dist/model.js is the app's model sources.
export default defineConfig({
  resolve: {
    alias: [{ find: /^\.\.\/dist\/model\.js$/, replacement: fileURLToPath(new URL("../engine/scripts/model-entry.js", import.meta.url)) }],
  },
  test: { environment: "node", include: ["test/**/*.test.js"] },
});
