// Command-line options for the template tools: --name value, --name=value, --flag.
export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) {
      out._.push(a);
      continue;
    }
    const [k, inline] = a.slice(2).split("=");
    const next = argv[i + 1];
    const value = inline !== undefined ? inline : next && !next.startsWith("--") ? (i++, next) : true;
    out[k] = k === "part" && out[k] ? [].concat(out[k], value) : value;
  }
  return out;
}

