// Opens the web editor with a resume file loaded, for polishing by eye. The
// app runs locally (127.0.0.1) and imports the file as a new resume, never over
// one already there (see consumeHandoff in app/src/resume/library.js).
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { parseResumeText, readResumeSource } from "./resume-file.js";
import { serveApp } from "./server.js";

// `</script>` inside the JSON must not end the injected script early.
const scriptSafe = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

// The file's previous version, when it sits in a workspace that kept one
// (.shortlist/history, see workspace.js): the text an agent's last save
// replaced. null otherwise.
export async function previousVersion(path) {
  const dir = dirname(path);
  const file = basename(path);
  try {
    const index = JSON.parse(await readFile(join(dir, ".shortlist", "workspace.json"), "utf8"));
    const latest = index?.versions?.[file]?.[0]?.version;
    if (typeof latest !== "string" || !/^[\dT-]+Z$/.test(latest)) return null;
    const text = await readFile(join(dir, ".shortlist", "history", file, `${latest}.json`), "utf8");
    parseResumeText(text);
    return text;
  } catch {
    return null;
  }
}

// `before`: the text of an earlier version to review against. By default the
// workspace's previous version; false for none. With one, the editor shows
// what changed and offers Keep or Undo for each change.
export async function openInEditor(path, { port = 0, launch = true, before } = {}) {
  const { text } = await readResumeSource(path); // a Shortlist PDF hands over the backup it carries
  parseResumeText(text); // fail here, with a clear message, rather than in the browser
  const previous = before === false ? null : before === undefined ? await previousVersion(path) : before;
  if (previous !== null) parseResumeText(previous);
  const handoff = { id: randomUUID(), text, ...(previous !== null && previous !== text ? { before: previous } : {}) };
  const server = await serveApp({ port, inject: `<script>window.__SHORTLIST_IMPORT__=${scriptSafe(handoff)};</script>` });
  server.review = Boolean(handoff.before);
  if (launch) openUrl(server.url);
  return server;
}

function openUrl(url) {
  const [cmd, args] =
    process.platform === "darwin" ? ["open", [url]] : process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : ["xdg-open", [url]];
  try {
    spawn(cmd, args, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
  } catch {
    // No desktop opener (a server, a container): the CLI prints the URL anyway.
  }
}
