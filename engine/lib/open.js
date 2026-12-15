// Opens the web editor with a resume file loaded, for polishing by eye. The
// app runs locally (127.0.0.1) and imports the file as a new resume, never over
// one already there (see consumeHandoff in app/src/resume/library.js).
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { parseResumeText, readResumeSource } from "./resume-file.js";
import { serveApp } from "./server.js";

// `</script>` inside the JSON must not end the injected script early.
const scriptSafe = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

export async function openInEditor(path, { port = 0, launch = true } = {}) {
  const { text } = await readResumeSource(path); // a Shortlist PDF hands over the backup it carries
  parseResumeText(text); // fail here, with a clear message, rather than in the browser
  const handoff = { id: randomUUID(), text };
  const server = await serveApp({ port, inject: `<script>window.__SHORTLIST_IMPORT__=${scriptSafe(handoff)};</script>` });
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
