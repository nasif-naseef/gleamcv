// The MCP App (the MCP Apps extension): a small page a host such as Claude
// Desktop shows inside the chat after a resume tool runs. It shows the printed
// pages (pictures of the real PDF, from preview_resume), the page count, and an
// "Open in editor" button. The host's bridge client (@modelcontextprotocol/ext-apps)
// is inlined, so the page loads nothing from the network.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

export const PREVIEW_URI = "ui://shortlist/preview.html";

let cached;

// The bundled client is an ES module ending in `export{a as App,...}`. An inline
// script can't import, so the exports become a global instead.
function bridgeScript() {
  const path = createRequire(import.meta.url).resolve("@modelcontextprotocol/ext-apps/app-with-deps");
  const code = readFileSync(path, "utf8");
  const match = code.match(/export\s*\{([^}]*)\};?\s*$/);
  if (!match) throw new Error("Unexpected @modelcontextprotocol/ext-apps bundle: no export list.");
  const names = match[1].split(",").map((part) => {
    const [local, exported = local] = part.trim().split(/\s+as\s+/);
    return `${JSON.stringify(exported)}:${local}`;
  });
  return (code.slice(0, match.index) + `globalThis.ShortlistBridge={${names.join(",")}};`).replace(/<\/script/gi, "<\\/script");
}

const STYLE = `
:root { color-scheme: light dark; font-family: var(--font-sans, system-ui, sans-serif); }
body { margin: 0; padding: 12px; background: transparent; color: var(--color-text-primary, CanvasText); }
header { display: flex; gap: 12px; align-items: center; justify-content: space-between; flex-wrap: wrap; margin-bottom: 10px; }
.meta { font-size: 14px; }
.meta strong { font-weight: 600; }
.warn { color: #b3261e; }
button { font: inherit; font-size: 14px; padding: 6px 12px; border-radius: 8px; border: 1px solid #8886; background: Canvas; color: CanvasText; cursor: pointer; }
button:disabled { opacity: .6; cursor: default; }
.pages { display: flex; flex-direction: column; gap: 12px; align-items: center; }
.pages img { width: 100%; max-width: 640px; height: auto; background: #fff; box-shadow: 0 1px 4px #0003; border-radius: 2px; }
.note { font-size: 13px; opacity: .8; }
a { color: inherit; }
`;

const CLIENT = `
const { App } = globalThis.ShortlistBridge;
const app = new App({ name: "Shortlist preview", version: "1.0.0" });
const $ = (id) => document.getElementById(id);
let file = null;
let doc = "resume";

const say = (text) => { $("status").textContent = text; };

function show(data, images) {
  const n = data.pages;
  $("count").textContent = n + (n === 1 ? " page" : " pages") + (doc === "letter" ? " (cover letter)" : "");
  $("mismatch").hidden = data.match !== false;
  const box = $("pages");
  box.replaceChildren();
  images.forEach((src, i) => {
    const img = document.createElement("img");
    img.src = src;
    img.alt = "Page " + (i + 1) + " of " + images.length;
    box.append(img);
  });
  $("noimages").hidden = images.length > 0;
  say("");
}

async function loadPreview() {
  say("Printing the PDF…");
  try {
    const result = await app.callServerTool({ name: "preview_resume", arguments: { path: file, letter: doc === "letter" } }, { timeout: 180000 });
    if (result.isError) return say(result.content?.[0]?.text || "The preview failed.");
    show(result.structuredContent || {}, result._meta?.["shortlist/images"] || []);
  } catch (error) {
    say("The preview failed: " + error.message);
  }
}

app.ontoolinput = (params) => {
  const args = params.arguments || {};
  if (typeof args.path === "string") file = args.path;
  else if (typeof args.file === "string") file = args.file;
  doc = args.letter ? "letter" : "resume";
  $("open").disabled = !file;
  say("Working…");
};

app.ontoolresult = (result) => {
  if (result.isError) return say(result.content?.[0]?.text || "The tool failed.");
  const data = result.structuredContent || {};
  if (data.file) file = data.file;
  $("open").disabled = !file;
  const images = result._meta?.["shortlist/images"];
  if (images) show(data, images);
  else if (!file) say("Save the resume to a file to see its pages here.");
  else loadPreview(); // save_resume, patch_resume, apply_style: print the file they wrote
};

$("open").addEventListener("click", async () => {
  if (!file) return;
  $("open").disabled = true;
  say("Starting the editor…");
  try {
    const result = await app.callServerTool({ name: "open_editor", arguments: { path: file } });
    const url = result.structuredContent?.url;
    if (result.isError || !url) return say(result.content?.[0]?.text || "The editor didn't start.");
    const link = document.createElement("a");
    link.href = url; link.textContent = url; link.target = "_blank"; link.rel = "noopener";
    $("status").replaceChildren("Editor at ", link);
    try { await app.openLink({ url }); } catch {}
  } catch (error) {
    say("The editor didn't start: " + error.message);
  } finally {
    $("open").disabled = false;
  }
});

app.connect();
`;

export function previewHtml() {
  cached ??= `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Shortlist preview</title>
<style>${STYLE}</style>
</head>
<body>
<header>
  <div class="meta"><strong id="count">Resume preview</strong> <span id="mismatch" class="warn" hidden>(the preview and the PDF disagree on the page count)</span></div>
  <button id="open" type="button" disabled>Open in editor</button>
</header>
<p id="status" class="note" role="status" aria-live="polite">Waiting for the resume…</p>
<p id="noimages" class="note" hidden>No page pictures: install the optional package @napi-rs/canvas next to shortlist-resume to see them.</p>
<div id="pages" class="pages"></div>
<script>${bridgeScript()}</script>
<script>${CLIENT}</script>
</body>
</html>`;
  return cached;
}
