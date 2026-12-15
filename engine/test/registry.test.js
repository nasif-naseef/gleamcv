import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const pkg = JSON.parse(read("package.json"));
const manifest = JSON.parse(read("manifest.json"));
const server = JSON.parse(read("server.json"));

describe("the Claude Desktop bundle and MCP Registry entry", () => {
  it("carry the package's version", () => {
    expect(manifest.version).toBe(pkg.version);
    expect(server.version).toBe(pkg.version);
    expect(server.packages[0].version).toBe(pkg.version);
  });

  it("carry the package's description, short enough for the registry", () => {
    expect(manifest.description).toBe(pkg.description);
    expect(server.description).toBe(pkg.description);
    expect(pkg.description.length).toBeLessThanOrEqual(100);
  });

  it("name the npm package the registry verifies", () => {
    expect(server.name).toBe(pkg.mcpName);
    expect(server.packages[0]).toMatchObject({ registryType: "npm", identifier: pkg.name });
  });

  it("run the MCP server with the chosen folder", () => {
    expect(manifest.server.entry_point).toBe(Object.values(pkg.bin)[0].replace(/^\.\//, ""));
    expect(manifest.server.mcp_config.args).toEqual(["${__dirname}/cli.js", "mcp", "--dir", "${user_config.resume_dir}"]);
    expect(manifest.user_config.resume_dir.type).toBe("directory");
  });

  it("list every tool the server registers", () => {
    const registered = [...read("lib/mcp.js").matchAll(/register(?:App)?Tool\(\s*(?:server,\s*)?"([a-z_]+)"/g)].map((m) => m[1]);
    expect(manifest.tools.map((t) => t.name).sort()).toEqual(registered.sort());
  });
});
