// Temporary: which modules are in which chunk, with each module's rendered size (before minifying).
import { build } from "vite";
import { gzipSync } from "node:zlib";
const rows = [];
await build({
  configFile: new URL("../vite.config.js", import.meta.url).pathname,
  logLevel: "warn",
  build: { outDir: "/tmp/gleamcv-modsize", emptyOutDir: true },
  plugins: [
    {
      name: "module-sizes",
      generateBundle(_, bundle) {
        for (const chunk of Object.values(bundle)) {
          if (chunk.type !== "chunk") continue;
          for (const [id, m] of Object.entries(chunk.modules ?? {})) {
            const code = m.code ?? "";
            rows.push({ chunk: chunk.fileName, id: id.replace(process.cwd(), ""), rendered: m.renderedLength ?? code.length, gz: code ? gzipSync(code, { level: 9 }).length : 0 });
          }
        }
      },
    },
  ],
});
rows.sort((a, b) => a.chunk.localeCompare(b.chunk) || b.gz - a.gz);
for (const r of rows) if (r.rendered > 0) console.log(`MOD ${r.chunk} ${r.gz} ${r.rendered} ${r.id}`);
