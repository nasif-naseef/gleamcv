// The licence texts of the fonts the site and the engine's copy of it carry, as one
// file (build/licenses.txt, also in the npm package as dist/app/licenses.txt). The fonts
// are under the SIL Open Font License, which asks for its text to travel with them.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function fontLicences(root) {
  const groups = new Map(); // text -> font names
  const add = (name, text) => {
    const key = createHash("sha256").update(text.replace(/\s+/g, " ").trim()).digest("hex");
    if (!groups.has(key)) groups.set(key, { text, names: [] });
    groups.get(key).names.push(name);
  };
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  for (const dep of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).filter((d) => d.startsWith("@fontsource"))) {
    const file = join(root, "node_modules", dep, "LICENSE");
    if (existsSync(file)) add(dep.replace(/^@fontsource(-variable)?\//, ""), readFileSync(file, "utf8"));
  }
  for (const dir of ["app/src/fonts", "app/welcome/fonts"]) {
    const full = join(root, dir);
    if (!existsSync(full)) continue;
    for (const file of readdirSync(full).filter((f) => /^OFL-.*\.txt$/.test(f))) {
      add(file.replace(/^OFL-|\.txt$/g, ""), readFileSync(join(full, file), "utf8"));
    }
  }
  const out = ["Fonts in Shortlist and their licences", "", "Every font below is licensed as the text after its name says. The texts are the ones that come with each font.", ""];
  for (const { text, names } of [...groups.values()].sort((a, b) => a.names[0].localeCompare(b.names[0]))) {
    out.push("=".repeat(72), `Fonts: ${names.sort().join(", ")}`, "=".repeat(72), "", text.trim(), "");
  }
  return `${out.join("\n")}\n`;
}
