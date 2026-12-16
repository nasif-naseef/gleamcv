// The settings people give through the environment. The names were SHORTLIST_*
// before the product became GleamCV; an old setting still works when the new
// one is not set, so nobody's MCP configuration or shell profile breaks.
export function setting(name, env = process.env) {
  return env[`GLEAMCV_${name}`] || env[`SHORTLIST_${name}`] || undefined;
}
