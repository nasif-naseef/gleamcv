#!/usr/bin/env node
// gleamcv: validate, render and check resumes from the command line.
// Agents (Claude Code, Codex, Gemini CLI, ...) call these through their shell;
// --json gives them output they can parse. Exit codes: 0 ok, 1 failed, 2 usage.
import { readFileSync } from "node:fs";
import { basename, extname } from "node:path";
import { parseArgs } from "node:util";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

const HELP = `gleamcv ${version}: the engine behind GleamCV

Usage: gleamcv <command> [file] [options]

Commands:
  validate <resume.json>   Check a resume file; report anything the app would drop or change
  pages <resume.json>      Page count, exactly as the editor's preview shows it
  fit <resume.json>        Fit it to a page target by tightening spacing, margins, then text size
                           (--pages 1; default is the mode's norm; --out file writes the new options)
  render <resume.json>     Print the PDF through the GleamCV app (--out cv.pdf)
  text <cv.pdf>            Extract the text from a PDF, as an ATS parser reads it
  ats-check <resume.json>  Print it and check what an ATS parser would read (--keywords)
  check <resume.json>      What to fix before saving, what could be stronger and what is fine; no score
                           (counts pages by printing; --pages <n> gives the count instead)
  match <resume.json> <ad.txt>
                           Which names and repeated words in a job ad the resume has, and which it lacks
  compare <source> <target>
                           What the target lost from the source, and numbers or names it
                           added: an old CV (PDF or text) against its import, or a master
                           resume against a tailored copy
  share <resume.json>      A link that opens it read-only in the GleamCV web app; the resume is in
                           the link's # part, never uploaded, and anyone with the link can read it (--photo)
  export <resume.json>     The resume in another format: --format jsonresume (default; for other
                           tools), text (plain text for application forms) or docx (Word).
                           --out file.json|.txt|.docx, else printed; docx needs --out
  open <resume.json>       Open the web editor with this file loaded (as a new resume)
  format                   The resume file format: every field and allowed value
  example [mode]           An example resume file (student, professional, developer)
  mcp                      Run as an MCP server over stdio, for agents and MCP clients
  doctor                   Check that this machine can print: Node, a browser, a test page

Options:
  --out <file>    render: where to write the PDF (default: <resume>.pdf)
  --no-source     render: leave the resume's data out of the PDF. By default a copy is attached, so
                  the PDF opens again in the editor or here; anyone who gets the PDF can read it.
                  It holds only what that PDF shows: no hidden sections, no letter inside a resume
                  (or resume inside a letter), no hidden photo
  --no-tags       render: leave out the PDF's structure tags and language (by default they are
                  there, which screen readers use; the printed page and the text are the same)
  --pages <n>     fit: the page target (default: the mode's norm); check: the page count, when you have it
  --photo         share: include the photo (left out by default; it makes the link much longer)
  --format <f>    export: jsonresume, text or docx (default: from --out's extension, else jsonresume)
  --letter        pages, render: the cover letter instead of the resume
  --paper <size>  pages, fit, render, check: a4 or letter, instead of the file's own paper
                  (fit --out then writes it into the file)
  --port <n>      open: port for the local editor (default: any free port)
  --keywords <k>  ats-check: comma-separated keywords from the job ad to look for
  --dir <folder>  mcp: the folder for resume files and the workspace (default: GLEAMCV_DIR,
                  else the folder the client starts it in). Claude Desktop needs this.
  --json          Machine-readable output
  -h, --help      Show this help
  -v, --version   Show the version

A resume file is a GleamCV backup ("Save file" in the editor), a bare resume object,
a JSON Resume file (jsonresume.org), which is converted as it is read, or a PDF that
render printed (it carries the resume's backup; browser prints don't).
render and pages need Chrome, Edge, or Chromium (npx playwright install chromium),
or GLEAMCV_CHROME set to a browser executable.`;

const usage = (message) => {
  console.error(`${message}\n\nRun gleamcv --help for usage.`);
  process.exit(2);
};

let parsed;
try {
  parsed = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: "string" },
      "no-source": { type: "boolean" },
      "no-tags": { type: "boolean" },
      format: { type: "string" },
      letter: { type: "boolean" },
      photo: { type: "boolean" },
      port: { type: "string" },
      keywords: { type: "string" },
      dir: { type: "string" },
      pages: { type: "string" },
      paper: { type: "string" },
      json: { type: "boolean" },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
  });
} catch (error) {
  const option = String(error.message).match(/^Unknown option '([^']+)'/);
  if (option) usage(`Unknown option "${option[1]}".`);
  const missing = String(error.message).match(/^Option '([^']+)' (?:argument missing|argument is ambiguous)/) ?? String(error.message).match(/^Option '([^ ]+) <value>/);
  usage(missing ? `${missing[1].replace(/ <value>$/, "")} needs a value.` : String(error.message).split(". ")[0].replace(/\.$/, "") + ".");
}
// A closed pipe (`... | head -1`) is the reader's choice, not a failure.
process.stdout.on("error", (error) => {
  if (error.code === "EPIPE") process.exit(0);
  throw error;
});
const { values: opts, positionals } = parsed;
const [command, file, ...extra] = positionals;

if (opts.version) {
  console.log(version);
  process.exit(0);
}
if (opts.help || !command || command === "help") {
  console.log(HELP);
  process.exit(command || opts.help ? 0 : 2);
}
const COMMANDS = ["validate", "pages", "fit", "render", "text", "ats-check", "check", "match", "compare", "export", "share", "open", "format", "example", "mcp", "doctor"];
const NO_FILE = ["format", "example", "mcp", "doctor"]; // example takes an optional mode instead
if (!COMMANDS.includes(command)) usage(`Unknown command "${command}".`);
if (!file && !NO_FILE.includes(command)) usage(`${command} needs a file.`);
if (["format", "mcp", "doctor"].includes(command) && file) usage(`Unexpected argument "${file}".`);
const [target, ...rest] = command === "compare" || command === "match" ? extra : [undefined, ...extra];
if (command === "match" && !target) usage("match needs two files: the resume, then the job ad as a text file.");
if (command === "compare" && !target) usage("compare needs two files: the source, then the target.");
if (rest.length) usage(`Unexpected argument "${rest[0]}".`);
if (opts.dir !== undefined && command !== "mcp") usage("--dir is for mcp only.");
if (opts["no-source"] && command !== "render") usage("--no-source is for render only.");
if (opts["no-tags"] && command !== "render") usage("--no-tags is for render only.");
if (opts.format !== undefined && command !== "export") usage("--format is for export only.");
if (opts.format !== undefined && !["jsonresume", "json", "text", "txt", "docx"].includes(opts.format))
  usage(`Unknown export format "${opts.format}". Use jsonresume, text or docx.`);
if (command === "export" && opts.format === "docx" && !opts.out) usage("export --format docx needs --out <file.docx>.");
if (opts.paper !== undefined && !["pages", "fit", "render", "check"].includes(command)) usage("--paper is for pages, fit, render and check.");
if (opts.paper !== undefined && !["a4", "letter"].includes(opts.paper)) usage("--paper must be a4 or letter.");
const paper = opts.paper;

const print = (human, data) => console.log(opts.json ? JSON.stringify(data, null, 2) : human);
const show = (value) => (typeof value === "string" ? JSON.stringify(value) : JSON.stringify(value)?.slice(0, 60));
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const doc = opts.letter ? "letter" : "resume";

try {
  const lib = await import("./lib/index.js");

  if (command === "validate") {
    const result = await lib.validateFile(file);
    const lines = [`✔ ${file} is a valid resume (${{ backup: "GleamCV backup", pdf: "GleamCV PDF", jsonresume: "JSON Resume, converted" }[result.format] ?? "bare resume"}, ${result.mode} mode${result.person ? `, ${result.person}` : ""}).`];
    if (result.changes.length) {
      lines.push(`  The app would change ${plural(result.changes.length, "value")}:`);
      for (const c of result.changes) {
        lines.push(c.kind === "dropped" ? `  - dropped ${c.path || "(root)"}: ${show(c.from)}` : `  - changed ${c.path}: ${show(c.from)} → ${show(c.to)}`);
      }
    }
    const { resume, ...data } = result;
    print(lines.join("\n"), data);
  }

  if (command === "pages") {
    const { resume } = await lib.readResumeFile(file);
    const result = await lib.pages(resume, { doc, paper });
    print(`${plural(result.pages, "page")} (${result.paper === "letter" ? "US Letter" : "A4"})`, { file, doc, ...result });
  }

  if (command === "fit") {
    const target = opts.pages === undefined ? undefined : Number(opts.pages);
    if (target !== undefined && !(Number.isInteger(target) && target >= 1)) usage("--pages must be a whole number, 1 or more.");
    const r = await lib.fitFile(file, { pages: target, out: opts.out, paper });
    const names = { paper: "paper", spacing: "line spacing", margins: "side margins", size: "text size" };
    const changes = Object.entries(r.theme).map(([o, v]) => `${names[o]} ${v}`).join(", ");
    const human = r.fits && !Object.keys(r.theme).length
      ? `✔ Already ${plural(r.before, "page")} (target ${r.target}). Nothing to change.`
      : r.fits
        ? `✔ ${plural(r.before, "page")} → ${plural(r.pages, "page")} (target ${r.target}) with ${changes}.${r.out ? ` Wrote ${r.out}.` : " Add --out to write it."}`
        : `✖ Still ${plural(r.pages, "page")} at the tightest settings (target ${r.target}); nothing changed. Cut words or sections to fit.`;
    print(human, { file, ...r });
    if (!r.fits) process.exitCode = 1;
  }

  if (command === "render") {
    const { resume, name } = await lib.readResumeFile(file);
    const out = opts.out || `${basename(file, extname(file))}${opts.letter ? "-letter" : ""}.pdf`;
    const result = await lib.render(resume, { out, doc, paper, name, source: !opts["no-source"], tagged: !opts["no-tags"] });
    const warn = result.match ? "" : `\n⚠ The editor's preview shows ${plural(result.previewPages, "page")}; please report this mismatch.`;
    const notes = (result.warnings ?? []).map((w) => `\n⚠ ${w}`).join("");
    print(`✔ Wrote ${out} (${plural(result.pages, "page")}, ${result.paper === "letter" ? "US Letter" : "A4"}).${warn}${notes}`, { file, doc, ...result });
    if (!result.match) process.exitCode = 1;
  }

  if (command === "export") {
    const { exportAs, exportTo, formatFor } = await import("./lib/export.js");
    const format = { json: "jsonresume", txt: "text" }[opts.format] ?? opts.format ?? formatFor(opts.out);
    const { resume } = await lib.readResumeFile(file);
    if (opts.out) {
      await exportTo(resume, format, opts.out);
      const note = {
        jsonresume: "JSON Resume. Custom sections, the look and the cover letter aren't part of that format.",
        text: "plain text",
        docx: "Word, one column",
      }[format];
      print(`✔ Wrote ${opts.out} (${note}).`, { file, out: opts.out, format });
    } else {
      const text = await exportAs(resume, format);
      if (opts.json && format === "text") console.log(JSON.stringify({ file, format, text }, null, 2));
      else process.stdout.write(text);
    }
  }

  if (command === "share") {
    const result = await lib.shareFile(file, { photo: Boolean(opts.photo) });
    const lines = [result.url, "", `${result.length} characters. ${result.note}`];
    if (result.warning) lines.push(`⚠ ${result.warning}`);
    print(lines.join("\n"), { file, ...result });
    if (!result.safe) process.exitCode = 1;
  }

  if (command === "text") {
    const { pages, warning } = await lib.extractText(file);
    print(pages.map((t, i) => (pages.length > 1 ? `--- page ${i + 1} ---\n${t}` : t)).join("\n\n"), { file, pages, ...(warning && { warning }) });
    if (warning) {
      if (!opts.json) console.error(warning);
      process.exitCode = 1;
    }
  }

  if (command === "ats-check") {
    const { resume } = await lib.readResumeFile(file);
    const { atsCheck } = await import("./lib/ats.js");
    const result = await atsCheck(resume, { keywords: opts.keywords ? opts.keywords.split(",") : [] });
    const mark = { pass: "✔", warn: "!", fail: "✖", info: "i" };
    const human = [
      `${result.ok ? "✔ Reads cleanly" : "✖ Problems found"}: ${result.summary.fail} failed, ${result.summary.warn} warnings, ${result.summary.pass} passed.`,
      ...result.checks.map((c) =>
        [`${mark[c.status]} ${c.title}`, c.status !== "pass" && c.detail ? c.detail.replace(/^/gm, "    ") : "", c.status !== "pass" && c.fix ? `    Fix: ${c.fix}` : ""]
          .filter(Boolean)
          .join("\n")
      ),
    ].join("\n");
    print(human, { file, ...result });
    if (!result.ok) process.exitCode = 1;
  }

  if (command === "check") {
    const { resume } = await lib.readResumeFile(file);
    const { checkResume } = await import("./lib/check.js");
    const result = await checkResume(resume, { pages: opts.pages === undefined ? undefined : Number(opts.pages), count: (r) => lib.pages(r, { doc: "resume", paper }) });
    const { text, ...data } = result;
    print([`${file}${result.pages ? ` (${plural(result.pages, "page")})` : ""}`, text || "Nothing to fix.", ...(result.note ? ["", result.note] : [])].join("\n"), { file, ...data });
    if (result.faults.length) process.exitCode = 1;
  }

  if (command === "match") {
    const { resume } = await lib.readResumeFile(file);
    const { matchAd } = await import("./lib/match.js");
    const result = matchAd(resume, readFileSync(target, "utf8"));
    const list = (found) => result.terms.filter((t) => t.found === found).map((t) => t.term).join(", ");
    const human = result.total
      ? [`${result.found} of ${plural(result.total, "term")} from the ad appear in the resume.`, `Has: ${list(true) || "none"}`, `Lacks: ${list(false) || "none"}`, ...(result.truncated ? [`The ad has ${result.omitted} more terms than are listed here.`] : []), ...(result.note ? [result.note] : []), "Add a missing term only where it is true of the person's work."].join("\n")
      : ["No names or repeated words found in the ad. Is it the full text?", ...(result.note ? [result.note] : [])].join("\n");
    print(human, { resume: file, ad: target, ...result });
  }

  if (command === "compare") {
    const { compareFiles } = await import("./lib/compare.js");
    const result = await compareFiles(file, target);
    const human = [
      result.ok
        ? `✔ ${target} covers every line of ${file} that it could judge (${result.source.lines} of ${plural(result.source.total, "line")}; ${result.source.exactChecked} short ones had to match whole) and adds no numbers, names or new wording.`
        : `${target} against ${file}: ${Math.round(result.coverage * 100)}% of ${plural(result.source.lines, "line")} covered.`,
      ...(result.missing.length ? ["Lines not covered (lost, or reworded beyond recognition):", ...result.missing.map((m) => `  - ${m.line}`)] : []),
      ...(result.newNumbers.length ? [`Numbers only in ${target}: ${result.newNumbers.join(", ")}`] : []),
      ...(result.newNames.length ? [`Names only in ${target}: ${result.newNames.join(", ")}`] : []),
      ...(result.added.length ? [`Lines with words that are not in ${file}:`, ...result.added.map((a) => `  - ${a.line} (new: ${a.newWords.join(", ")})`)] : []),
      ...(result.movedNumbers.length ? [`Numbers printed in a different line than in ${file}:`, ...result.movedNumbers.map((a) => `  - ${a.line} (${a.numbers.join(", ")})`)] : []),
      ...(result.ok ? [] : ["Check each one: keep it only if it's true and the user said so."]),
    ].join("\n");
    print(human, { source: file, target, ...result });
    if (!result.ok) process.exitCode = 1;
  }

  if (command === "format") {
    const { formatGuide, describeFormat } = await import("./lib/format.js");
    print(formatGuide(), describeFormat());
  }

  if (command === "example") {
    const { exampleText } = await import("./lib/examples.js");
    const text = await exampleText(file || "professional");
    console.log(opts.json ? JSON.stringify(JSON.parse(text), null, 2) : text.trimEnd());
  }

  if (command === "doctor") {
    const { doctor } = await import("./lib/doctor.js");
    const result = await doctor();
    const human = result.checks
      .map((c) => [`${{ pass: "✔", warn: "!" }[c.status] ?? "✖"} ${c.name}: ${c.detail}`, c.fix ? c.fix.replace(/^/gm, "    ") : ""].filter(Boolean).join("\n"))
      .concat(result.ok ? "Ready to print." : "Fix the problems above, then run doctor again.")
      .join("\n");
    print(human, result);
    if (!result.ok) process.exitCode = 1;
  }

  if (command === "mcp") {
    const { createMcpServer } = await import("./lib/mcp.js");
    const { StdioServerTransport } = await import("@modelcontextprotocol/sdk/server/stdio.js");
    // Clients like Claude Desktop don't start the server in the person's
    // folder, so --dir (or GLEAMCV_DIR) says where the resumes live.
    const chosen = opts.dir ?? (await import("./lib/env.js")).setting("DIR");
    let cwd = process.cwd();
    if (chosen) {
      const { resolve } = await import("node:path");
      const { homedir } = await import("node:os");
      const { statSync } = await import("node:fs");
      cwd = resolve(chosen.replace(/^~(?=$|[/\\])/, homedir()));
      if (!statSync(cwd, { throwIfNoEntry: false })?.isDirectory()) usage(`The folder "${chosen}" isn't a folder this computer has. Make it first, or check the path.`);
    }
    const server = createMcpServer({ version, cwd });
    await server.connect(new StdioServerTransport());
    // stdout is the protocol channel from here on: log to stderr only.
    console.error(`gleamcv ${version}: MCP server ready on stdio`);
  }

  if (command === "open") {
    const port = opts.port === undefined ? 0 : Number.parseInt(opts.port, 10);
    if (!Number.isInteger(port) || port < 0 || port > 65535) usage(`--port must be a number from 0 to 65535.`);
    const server = await lib.openInEditor(file, { port });
    const review = server.review ? "\nIt shows what changed since the previous version, with Keep or Undo for each change." : "";
    print(`Editor running at ${server.url} with ${file} loaded as a new resume.${review}\nSave your changes with "Save file" in the editor. Press Ctrl+C to stop.`, {
      file,
      url: server.url,
      review: server.review,
    });
    process.on("SIGINT", () => server.close().then(() => process.exit(0)));
  }
} catch (error) {
  const known = ["ResumeFileError", "NoBrowserError", "RenderError", "RangeError", "CompareError"].includes(error.constructor?.name) || error.code === "ENOENT";
  if (opts.json) console.log(JSON.stringify({ ok: false, error: error.message }, null, 2));
  else console.error(`✖ ${known ? error.message : `Something went wrong: ${error.stack || error.message}`}`);
  process.exit(1);
}
