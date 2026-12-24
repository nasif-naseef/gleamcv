// The MCP server: the engine's operations as tools, for any MCP client
// (Claude Code and Desktop, Codex, Gemini CLI, Cursor, ...). Run it with
// `gleamcv mcp` (stdio). Relative paths resolve against the server's
// working directory, which clients set to the project folder.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { RESOURCE_MIME_TYPE, registerAppResource, registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import { resolve } from "node:path";
import { z } from "zod";
import { formatGuide } from "./format.js";
import { exampleText, EXAMPLE_MODES } from "./examples.js";
import { changes, parseResumeText, readResumeFile } from "./resume-file.js";
import { pages, render } from "./render.js";
import { fit, fitFile } from "./fit.js";
import { setSettings, setSettingsFile, settingsGuide } from "./settings.js";
import { matchAd } from "./match.js";
import { checkResume } from "./check.js";
import { extractText } from "./text.js";
import { openInEditor } from "./open.js";
import { EXPORT_FORMATS, EXTENSIONS, exportAs, exportTo } from "./export.js";
import { preview } from "./preview.js";
import { PREVIEW_URI, previewHtml } from "./mcp-app.js";
import { atsCheck } from "./ats.js";
import { compareContent, contentOf, readContent } from "./compare.js";
import {
  listApplications,
  listVersions,
  keepFile,
  keepVersion,
  patchResume,
  restoreVersion,
  saveResume,
  tailorResume,
  templateList,
  trackApplication,
  workspaceFile,
  workspaceStatus,
} from "./workspace.js";
import { INTERVIEW_KINDS, PAGE_SETTINGS, STATUSES } from "../dist/model.js";
import { REGISTER_IDS, applyStyle, applyStyleFile, deal } from "./styles.js";
import { shareLinkFor } from "./share.js";
import { setting } from "./env.js";
import { SITE_URL } from "./site.js";
import { guardNamed, guardRead, guardWrite, rootOf } from "./guard.js";
import { LOCAL_INSTRUCTIONS } from "./guidance.js";

// Writes that are safe to repeat with the same input (the same file results).
const REPEATABLE = new Set(["save_resume", "apply_style", "set_page_settings", "fit_to_pages", "render_pdf", "export_resume"]);

const source = {
  path: z.string().optional().describe("Path to a resume file (GleamCV backup, bare resume JSON, JSON Resume, or a PDF that render_pdf printed). Relative to the project folder."),
  resume: z.record(z.any()).optional().describe("The resume (or backup) object itself, instead of a path."),
};

// A resume from a path (read only inside the resume folder, through `readable`) or the object itself.
async function load({ path, resume }, readable) {
  if (path && resume) throw new Error("Give either path or resume, not both.");
  if (path) return readResumeFile(await readable(path));
  if (resume) return parseResumeText(JSON.stringify(resume));
  throw new Error("Give a path to a resume file, or the resume object.");
}

const ok = (data) => ({ content: [{ type: "text", text: typeof data === "string" ? data : JSON.stringify(data, null, 2) }] });
const fail = (error) => ({ content: [{ type: "text", text: error.message }], isError: true });
const tool = (fn) => async (args) => {
  try {
    return ok(await fn(args));
  } catch (error) {
    return fail(error);
  }
};
// Tools the preview MCP App reads: the same text, plus the result as
// structuredContent for the app (text-only hosts such as Claude Code ignore it).
const uiTool = (fn) => async (args) => {
  try {
    const data = await fn(args);
    return { ...ok(data), structuredContent: data };
  } catch (error) {
    return fail(error);
  }
};
const ui = { ui: { resourceUri: PREVIEW_URI } };


export function createMcpServer({ version = "0.0.0", cwd = process.cwd(), outDir = setting("OUT_DIR") } = {}) {
  // A file a tool writes: checked, and an earlier file of that name is kept as a version first.
  const writable = async (path, extension, what, options) => {
    const full = await guardWrite(cwd, path, extension, what, { outDir, ...options });
    const root = await rootOf(cwd, full, outDir);
    if (root) await keepFile(root, full, { note: `replaced by ${what.toLowerCase()}` });
    return full;
  };
  const readable = (path) => guardRead(cwd, path, { outDir });
  // A resume file a tool rewrites in place: inside the workspace, and the version it replaces is kept first.
  const rewritable = async (file, note) => {
    const { full, rel } = await workspaceFile(cwd, file);
    return { full, rel, beforeWrite: () => keepVersion(cwd, rel, { note }) };
  };
  const server = new McpServer({ name: "gleamcv", title: "GleamCV", version, websiteUrl: SITE_URL }, { instructions: LOCAL_INSTRUCTIONS });
  // Every tool says all four hints, so a client never guesses: nothing here deletes anything (a
  // replaced resume is kept as a version), and nothing reaches beyond this computer.
  for (const name of ["registerTool"]) {
    const original = server[name].bind(server);
    server[name] = (toolName, config, handler) =>
      original(toolName, { ...config, annotations: { destructiveHint: false, idempotentHint: Boolean(config.annotations?.readOnlyHint) || REPEATABLE.has(toolName), openWorldHint: false, readOnlyHint: false, ...config.annotations } }, handler);
  }
  const editors = []; // `open_editor` servers, closed with the MCP server

  // The MCP App: hosts that support MCP Apps (Claude Desktop) show this page in
  // the chat after preview_resume, save_resume, patch_resume and apply_style.
  registerAppResource(
    server,
    "Resume preview",
    PREVIEW_URI,
    { description: "The printed pages of a resume, with its page count and an Open in editor button." },
    async () => ({ contents: [{ uri: PREVIEW_URI, mimeType: RESOURCE_MIME_TYPE, text: previewHtml() }] })
  );
  // A4 or US Letter, instead of the resume's own theme.paper.
  const paper = z.enum(["a4", "letter"]).optional().describe("a4 or letter: print on this paper instead of the resume's own (theme.paper).");

  server.registerTool(
    "resume_format",
    {
      title: "Resume file format",
      description: "The GleamCV resume file format: every field, what it means, and the allowed values.",
      annotations: { readOnlyHint: true },
    },
    tool(async () => formatGuide())
  );

  server.registerTool(
    "example_resume",
    {
      title: "Example resume",
      description: "A complete example resume file for an audience mode, to copy the structure from.",
      inputSchema: { mode: z.enum(EXAMPLE_MODES).default("professional") },
      annotations: { readOnlyHint: true },
    },
    tool(async ({ mode }) => exampleText(mode))
  );

  server.registerTool(
    "validate_resume",
    {
      title: "Validate a resume",
      description: "Checks a resume file and lists every value the GleamCV app would drop or change (unknown fields, wrong types, unknown options).",
      inputSchema: source,
      annotations: { readOnlyHint: true },
    },
    tool(async (args) => {
      const { resume, raw, name, format } = await load(args, readable);
      return { ok: true, format, name, person: resume.info.name, mode: resume.mode, changes: changes(raw, resume) };
    })
  );

  server.registerTool(
    "share_link",
    {
      title: "Share link",
      description:
        "A link that opens the resume read-only in the GleamCV web app, with Print and 'Make a copy to edit'. The resume is packed into the link's # fragment, so it is never uploaded; anyone with the link can read it. The photo is left out unless photo is true. `safe` is false for links over 8000 characters, which chat apps and mail may cut.",
      inputSchema: { ...source, photo: z.boolean().default(false).describe("Include the photo (makes the link much longer).") },
      annotations: { readOnlyHint: true },
    },
    tool(async ({ photo, ...args }) => {
      const { resume, name } = await load(args, readable);
      return shareLinkFor({ format: "shortlist", version: 1, name, resume }, { photo });
    })
  );

  server.registerTool(
    "count_pages",
    {
      title: "Count pages",
      description: "How many pages the resume (or its cover letter) prints on, on its paper (A4 or US Letter: theme.paper), exactly as the GleamCV editor's preview shows it. Use it to check length before rendering.",
      inputSchema: { ...source, letter: z.boolean().default(false).describe("Count the cover letter instead of the resume."), paper },
      annotations: { readOnlyHint: true },
    },
    tool(async ({ letter, paper: size, ...args }) => {
      const { resume } = await load(args, readable);
      return pages(resume, { doc: letter ? "letter" : "resume", paper: size });
    })
  );

  server.registerTool(
    "fit_to_pages",
    {
      title: "Fit to a page target",
      description:
        "Fits the resume to a page target by tightening page options only, never the words: line spacing, then side margins, then text size, one notch at a time, counting pages as the editor's preview does. Returns the options to set (theme) and what each step gave. If even the tightest settings don't fit, nothing is changed and fits is false: cut words or sections then. Without a target, it is one page for students and two for the others. With apply and a path, writes the options into that file (only when it fits).",
      inputSchema: {
        ...source,
        pages: z.number().int().min(1).optional().describe("Target page count. Default: the mode's norm."),
        apply: z.boolean().default(false).describe("Write the new page options into the file at path. Needs path."),
        paper,
      },
    },
    tool(async ({ pages: target, apply, paper: size, ...args }) => {
      if (apply && !args.path) throw new Error("apply needs a path to write to.");
      if (apply) {
        const { full, beforeWrite } = await rewritable(args.path, "fit to pages");
        return fitFile(full, { pages: target, out: full, paper: size, beforeWrite });
      }
      const { resume } = await load(args, readable);
      return fit(resume, { pages: target, paper: size });
    })
  );

  // One field per page setting, from the list the editor's Look screen uses (settings.js).
  const settingsShape = Object.fromEntries(
    Object.entries(PAGE_SETTINGS).map(([key, s]) => [key, z.enum(s.values).optional().describe(`${s.label}: ${s.shown.map((v) => `${v} (${s.labels[v]})`).join(", ")}.`)])
  );
  registerAppTool(
    server,
    "set_page_settings",
    {
      _meta: ui,
      title: "Change page settings",
      description: `Changes the page settings the editor's Look screen has, and nothing else: ${settingsGuide()}. Give only the ones to change. A value the editor doesn't offer is refused with the allowed ones, and so is the small text size where a template's text would print under 9.5pt. With a path, writes them into that file and keeps everything else (the earlier file is kept as a version); with a resume object, returns the changed resume. Run count_pages after, since size, spacing, margins and paper change the length; to reach a page target, use fit_to_pages instead.`,
      inputSchema: { ...source, settings: z.object(settingsShape).strict().describe("The settings to change, e.g. { spacing: \"compact\", paper: \"letter\" }.") },
    },
    uiTool(async ({ settings, ...args }) => {
      if (args.path && !args.resume) {
        const { full, beforeWrite } = await rewritable(args.path, "page settings");
        return { file: args.path, ...(await setSettingsFile(full, settings, { beforeWrite })) };
      }
      const { resume } = await load(args, readable);
      return setSettings(resume, settings);
    })
  );

  const card = z
    .object({
      template: z.string(),
      primary: z.string(),
      secondary: z.string(),
      fontFamily: z.string(),
      size: z.string().optional(),
      spacing: z.string().optional(),
      margins: z.string().optional(),
      align: z.string().optional(),
    })
    .passthrough()
    .describe("A card from deal_styles, as it came.");

  server.registerTool(
    "deal_styles",
    {
      title: "Deal style ideas",
      description:
        "Deals a hand of five whole looks from a seed, as the editor's Style ideas do: the look the seed rolls (role dealt), GleamCV's own pick for this resume (pick), two challengers that argue with the dealt look (challenger, each with a verdict) and the plain resume most people send (usual), which every hand keeps as the baseline. Every card has a label, a one-sentence thesis and an honest risk. Every look prints well and its colours pass contrast for colour-blind readers too. The same seed, round, register and steer deal the same hand. For a re-roll, give round + 1, the codes already shown in exclude, and a register of plain, safer or bolder; steer takes plain words ('warmer, serif, fits on one page', 'navy, two columns', 'like a ferry timetable') and the words the dealer could not use come back in unknown. From round 2 the result has an ask; exhausted means every look for that steer has been shown. A card is put on a resume with apply_style.",
      inputSchema: {
        seed: z.string().optional().describe("Any words. Leave out for a new seed, which is returned."),
        round: z.number().int().min(0).default(0).describe("The re-roll count: 0, then 1, 2..."),
        register: z.enum(REGISTER_IDS).default("plain").describe("How the re-roll leans: plain, safer (quieter, more familiar) or bolder."),
        steer: z.string().default("").describe("What the person wants, in plain words: colours (warmer, cooler, navy, green), type (serif, sans), columns, fits on one page, quieter, bolder, or a thing to look like."),
        exclude: z.array(z.string()).default([]).describe("Codes of cards already shown, so a re-roll repeats none of them. The usual (classic) is dealt every time as the baseline."),
        mode: z.enum(["student", "professional", "developer"]).default("professional").describe("The resume's mode: GleamCV's pick fits it."),
      },
      annotations: { readOnlyHint: true },
    },
    tool(async (args) => deal(args))
  );

  registerAppTool(
    server,
    "apply_style",
    {
      _meta: ui,
      title: "Apply a style idea",
      description:
        "Puts a card from deal_styles on a resume: its template, with the card's colours, font and spacing as the person's changes to that template (they stay with it, and the editor can reset to the template's own look). change alters the card first, in plain words: darker, lighter, warmer, cooler, quieter, bolder, in a serif, in a sans, tighter or fits on one page, roomier, bigger or smaller text, centred, or a colour such as green or navy; colours stay legible. Words it couldn't use come back in unusedChangeWords. With a path, writes the new theme into that file and keeps everything else; with a resume object, returns the restyled resume. Run count_pages after, since a new template or size can change the length.",
      inputSchema: { ...source, card, change: z.string().optional().describe("Alter the card first, e.g. 'darker, in a serif'.") },
    },
    uiTool(async ({ card: chosen, change, ...args }) => {
      if (args.path && !args.resume) {
        const { full, beforeWrite } = await rewritable(args.path, "apply style");
        return { file: args.path, ...(await applyStyleFile(full, chosen, { change, beforeWrite })) };
      }
      const { resume } = await load(args, readable);
      return applyStyle(resume, chosen, { change });
    })
  );

  server.registerTool(
    "render_pdf",
    {
      title: "Render the PDF",
      description:
        "Prints the resume (or cover letter) to a PDF through the GleamCV app, so it matches the editor's preview, on its paper (A4 or US Letter: theme.paper). Returns the page count, whether the preview agrees, the paper and the PDF's page size in points. The PDF carries a copy of the resume as an attachment, so it opens again as an editable resume in the editor and in every tool that takes a resume file. Anyone who gets the PDF can read that copy. It holds only what the PDF shows: no hidden sections, no cover letter inside a resume (or resume inside a letter), no hidden photo. Set include_source to false to leave it out.",
      inputSchema: {
        ...source,
        out: z.string().describe("Where to write the PDF, e.g. cv.pdf. Relative to the project folder."),
        letter: z.boolean().default(false).describe("Render the cover letter instead of the resume."),
        paper,
        tagged: z.boolean().default(true).describe("Mark headings, lists and links in the PDF and set its language, which screen readers use. false for a PDF without them."),
        include_source: z.boolean().default(true).describe("Attach a copy of what the PDF shows, so it can be opened and edited again. false for a PDF without it."),
      },
    },
    tool(async ({ out, letter, paper: size, include_source, tagged, ...args }) => {
      const { resume, name } = await load(args, readable);
      const full = await writable(out, ".pdf", "The PDF");
      const result = await render(resume, { out: full, doc: letter ? "letter" : "resume", paper: size, name, source: include_source, tagged });
      return { ...result, out, path: full };
    })
  );

  registerAppTool(
    server,
    "preview_resume",
    {
      title: "Preview the printed resume",
      description:
        "Prints the resume (or cover letter) through the GleamCV app, as render_pdf does, and shows its pages in the chat where the host supports MCP Apps (Claude Desktop), with the page count and an Open in editor button. Elsewhere it returns the page count. Writes no file.",
      inputSchema: { ...source, letter: z.boolean().default(false).describe("Preview the cover letter instead of the resume.") },
      annotations: { readOnlyHint: true },
      _meta: ui,
    },
    async ({ letter, ...args }) => {
      try {
        const { resume } = await load(args, readable);
        const { images, ...result } = await preview(resume, { doc: letter ? "letter" : "resume" });
        const data = { ...(args.path ? { file: args.path } : {}), doc: letter ? "letter" : "resume", ...result };
        // The pictures go in _meta, for the app only: they'd only fill the model's context.
        return { ...ok(data), structuredContent: data, _meta: { "gleamcv/images": images } };
      } catch (error) {
        return fail(error);
      }
    }
  );

  server.registerTool(
    "export_resume",
    {
      title: "Export the resume",
      description:
        "The resume in another format. text: plain text for pasting into an application form or an ATS box (headings, entries, • bullets, links as addresses, in the page language and section order). docx: a one-column Word file with real headings and bullet lists, for forms that ask for Word (needs out). jsonresume: the JSON Resume format, for other resume tools. Without out, text and jsonresume are returned; with out, the file is written (its extension must match: .txt, .docx, .json). The PDF from render_pdf is still the one to send.",
      inputSchema: {
        ...source,
        format: z.enum(EXPORT_FORMATS).default("text"),
        out: z.string().optional().describe("Where to write the file, e.g. cv.docx. Relative to the project folder. Required for docx."),
      },
    },
    tool(async ({ format, out, ...args }) => {
      const { resume } = await load(args, readable);
      if (out) {
        const full = await writable(out, EXTENSIONS[format], "The export");
        return { ...(await exportTo(resume, format, full)), out, path: full };
      }
      if (format === "docx") throw new Error("A Word file needs out, e.g. cv.docx.");
      const result = await exportAs(resume, format);
      return format === "jsonresume" ? JSON.parse(result) : result;
    })
  );

  server.registerTool(
    "pdf_text",
    {
      title: "Extract PDF text",
      description: "The text of a PDF in reading order, one string per page: what an applicant tracking system's parser reads. It shows whether anything got lost or scrambled.",
      inputSchema: { path: z.string().describe("Path to the PDF: relative to the project folder, or a full path to a PDF in a folder that is not hidden, such as an old resume in Downloads. Its text is read by the assistant, so it goes to the assistant's provider.") },
      annotations: { readOnlyHint: true },
    },
    // A person's old resume is often in Downloads, so a PDF is read from anywhere, but only a real
    // PDF (judged after following links) and never from a hidden folder. Only its text comes back,
    // and it goes to the assistant and its provider.
    tool(async ({ path }) => extractText(await guardNamed(cwd, path, "pdf", { outDir })))
  );

  server.registerTool(
    "ats_check",
    {
      title: "ATS check",
      description:
        "Prints the resume and checks what an applicant tracking system's parser would read: contact details, headings as words, every line present, reading order, length, fonts, and optional job-ad keywords. Each check passes, warns or fails, with a fix.",
      inputSchema: { ...source, keywords: z.array(z.string()).default([]).describe("Keywords from the job ad to look for, in its own words.") },
      annotations: { readOnlyHint: true },
    },
    tool(async ({ keywords, ...args }) => {
      const { resume } = await load(args, readable);
      return atsCheck(resume, { keywords });
    })
  );

  server.registerTool(
    "check_resume",
    {
      title: "Check a resume before saving",
      description:
        "What is wrong with a resume (a missing name or contact, a link that cannot open, an email or phone that looks wrong, a job with no dates or title, an end before a start, a cut summary, too many pages, a photo where the country advises against it), gentle wording hints that quote the person's own text and ask a question (English text only), and what is fine. Each item says where it is. There is no score. It reads the resume's data; ats_check prints the PDF and reads its text. Show faults first, then hints; the hints are questions for the person, not edits to make.",
      inputSchema: { ...source, pages: z.number().int().min(1).optional().describe("The page count, if you know it. Otherwise it is counted by printing (needs a browser)."), paper },
      annotations: { readOnlyHint: true },
    },
    tool(async ({ pages: given, paper: size, ...args }) => {
      const { resume } = await load(args, readable);
      const { text, ...result } = await checkResume(resume, { pages: given, count: (r) => pages(r, { doc: "resume", paper: size }) });
      return result;
    })
  );

  server.registerTool(
    "match_job_ad",
    {
      title: "Match a job ad",
      description:
        "Lists the names (tools, technologies, acronyms) and repeated words in a job ad, and whether the resume has each one. It shows what a tailored resume still lacks. A missing term is advice, not an error; it applies only where it is true of the person's work.",
      inputSchema: { ...source, ad: z.string().describe("The job ad's text.") },
      annotations: { readOnlyHint: true },
    },
    tool(async ({ ad, ...args }) => {
      const { resume } = await load(args, readable);
      return matchAd(resume, ad);
    })
  );

  server.registerTool(
    "compare_resumes",
    {
      title: "Compare two versions",
      description:
        "Compares a source with a target and lists source lines the target doesn't cover, plus numbers, names and lines with new words that appear only in the target, and numbers printed in a different line than in the source. It is used after importing an old CV (source: its PDF or text file; target: the new resume.json) and after tailoring (source: the master; target: the copy). Each item it lists is for the person to confirm.",
      inputSchema: {
        source: z.string().optional().describe("Path to the source: a PDF, a text or Markdown file, or a resume file. Relative to the project folder."),
        sourceText: z.string().optional().describe("The source as plain text, instead of a path (for example a Word document you have read)."),
        target: z.string().optional().describe("Path to the target resume file. Relative to the project folder."),
        targetResume: z.record(z.any()).optional().describe("The target resume (or backup) object itself, instead of a path."),
      },
      annotations: { readOnlyHint: true },
    },
    tool(async ({ source: s, sourceText, target, targetResume }) => {
      if (!s === !sourceText) throw new Error("Give either source (a path) or sourceText.");
      if (!target === !targetResume) throw new Error("Give either target (a path) or targetResume.");
      const from = s ? await readContent(await readable(s)) : contentOf(sourceText);
      const to = target ? await readContent(await readable(target)) : contentOf(targetResume);
      return compareContent(from, to);
    })
  );

  server.registerTool(
    "open_editor",
    {
      title: "Open in the editor",
      description:
        "Starts the GleamCV web editor locally with this resume file loaded as a new resume, and returns its URL for the user to open. Changes are saved in the browser; the user saves a file back with \"Save file\". When the workspace kept a previous version of this file (an agent saved over it), the editor shows what changed against it, and the user can Keep or Undo each change; review is true then.",
      inputSchema: { path: z.string().describe("Path to the resume file (or a PDF GleamCV printed): relative to the project folder, or a full path in a folder that is not hidden, such as Downloads.") },
    },
    uiTool(async ({ path }) => {
      const editor = await openInEditor(await guardNamed(cwd, path, "resume", { outDir }), { launch: false });
      editors.push(editor);
      return {
        url: editor.url,
        review: editor.review,
        site: SITE_URL,
        note: `Open this URL in a browser. It stays available while this MCP server runs. GleamCV is also on the web at ${SITE_URL}; resumes saved in one don't show in the other.`,
      };
    })
  );

  // ---- the workspace: make, curate and track resumes in the project folder ----

  const file = z.string().describe("A resume file in the project folder, like resume.json.");

  server.registerTool(
    "workspace_status",
    {
      title: "Workspace status",
      description:
        "Everything in the project folder: each resume file (person, mode, template, which master a tailored copy came from and the job it is for, its copies, how many earlier versions are kept), applications by status, applications with no change for 10+ days that could use a follow-up, and resume files that applications name but that don't exist..",
      annotations: { readOnlyHint: true },
    },
    tool(async () => workspaceStatus(cwd))
  );

  registerAppTool(
    server,
    "save_resume",
    {
      _meta: ui,
      title: "Save a resume",
      description:
        "Writes a resume to a file in the project folder as a GleamCV backup, which the editor opens. Takes a GleamCV resume or backup, or a JSON Resume object (converted; whatever has no place is listed). If the file exists, the version it replaces is kept (list_versions, restore_version). Returns every value the app dropped or changed: those did not stick, so fix them. A template change brings that template's own look (colours, font, spacing), reported apart as look. patch_resume changes one part of an existing file.",
      inputSchema: {
        file,
        resume: z.record(z.any()).describe("The resume object (or a backup). Read resume_format first."),
        name: z.string().optional().describe("A name for it in the editor's resume list."),
        note: z.string().optional().describe("What this save changes, kept with the version it replaces."),
      },
    },
    uiTool(async ({ file: f, resume, name, note }) => {
      const saved = await saveResume(cwd, f, resume, { name, note });
      return { ...saved, path: resolve(cwd, saved.file) };
    })
  );

  registerAppTool(
    server,
    "patch_resume",
    {
      _meta: ui,
      title: "Edit a resume",
      description:
        'Applies edits to a resume file, all or none, and keeps the version they replace. Each op: {"op":"set","path":"info.name","value":"Ada"}, {"op":"insert","path":"experience","index":0,"value":{...}} (index defaults to the end), {"op":"remove","path":"skills[2]"}. Paths use dots and [n]. Returns values the app would not keep, and look when a new template brought its own look.',
      inputSchema: {
        file,
        ops: z
          .array(
            z.object({
              op: z.enum(["set", "insert", "remove"]),
              path: z.string(),
              value: z.any().optional(),
              index: z.number().int().min(0).optional(),
            })
          )
          .min(1),
        note: z.string().optional().describe("What the edit is for, kept with the version it replaces."),
      },
    },
    uiTool(async ({ file: f, ops, note }) => patchResume(cwd, f, ops, { note }))
  );

  server.registerTool(
    "tailor_resume",
    {
      title: "Copy a resume for a job",
      description:
        "Copies a resume (the master) for one job, to a new file named from the company and role (or `file`), and records where it came from, so the master is never edited. Returns the new file's name and path. The copy is edited with patch_resume and checked against the master with compare_resumes.",
      inputSchema: {
        from: z.string().describe("The resume to copy, like resume.json."),
        company: z.string(),
        role: z.string().default(""),
        link: z.string().default("").describe("The job ad's address."),
        file: z.string().optional().describe("A file name for the copy instead of the default, like resume.acme.json."),
      },
    },
    tool(async (args) => {
      const made = await tailorResume(cwd, args);
      return { ...made, path: resolve(cwd, made.file) };
    })
  );

  server.registerTool(
    "list_versions",
    {
      title: "Earlier versions",
      description: "The earlier versions kept of a resume file, newest first, each with the note of the save that replaced it.",
      inputSchema: { file },
      annotations: { readOnlyHint: true },
    },
    tool(async ({ file: f }) => listVersions(cwd, f))
  );

  server.registerTool(
    "restore_version",
    {
      title: "Restore a version",
      description: "Puts an earlier version of a resume file back. The current one is kept as a version, so this can be undone too.",
      inputSchema: { file, version: z.string().describe("A version from list_versions.") },
    },
    tool(async ({ file: f, version }) => restoreVersion(cwd, f, version))
  );

  server.registerTool(
    "track_application",
    {
      title: "Track an application",
      description:
        "Adds a job application to applications.json (the editor's Applications file), or updates the one with this id or the same company and role. A new status sets the date; notes are added, dated, and never replace earlier ones. `interview` and `contact` each add one to the application's list. Record the resume file that was sent.",
      inputSchema: {
        id: z.string().optional(),
        company: z.string().optional(),
        role: z.string().optional(),
        status: z.enum(STATUSES).optional(),
        link: z.string().optional(),
        resume: z.string().optional().describe("The resume file sent, like resume.acme-pm.json."),
        ad: z.string().optional().describe("The job ad's text, for the editor's keyword match."),
        notes: z.string().optional(),
        followUp: z.string().optional().describe('The date to follow up, YYYY-MM-DD; "" clears it.'),
        interview: z
          .object({
            when: z.string().optional().describe("YYYY-MM-DDTHH:MM local time, or YYYY-MM-DD."),
            kind: z.enum(INTERVIEW_KINDS).optional(),
            notes: z.string().optional(),
          })
          .optional()
          .describe("Adds one interview."),
        contact: z
          .object({
            name: z.string().optional(),
            role: z.string().optional(),
            contact: z.string().optional().describe("Email or link."),
          })
          .optional()
          .describe("Adds one contact."),
      },
    },
    tool(async (args) => trackApplication(cwd, args))
  );

  server.registerTool(
    "list_applications",
    {
      title: "List applications",
      description:
        "The applications in applications.json, newest first, optionally only one status, or (due: true) only open ones whose follow-up date has come.",
      inputSchema: { status: z.enum(STATUSES).optional(), due: z.boolean().optional() },
      annotations: { readOnlyHint: true },
    },
    tool(async ({ status, due }) => listApplications(cwd, { status, due }))
  );

  server.registerTool(
    "list_templates",
    {
      title: "Templates",
      description: 'The printed templates, with each one\'s layout and description (layout_of names the layout a world is drawn on). By default a few of each kind (safe, middle, daring) with their descriptions and the ids of the others in more; mode narrows that to one audience mode, layout lists every template on one layout, and all describes every one (a long answer). Set a template with patch_resume: {"op":"set","path":"theme.template","value":"<id>"}; "auto" follows the audience mode.',
      inputSchema: {
        mode: z.enum(["student", "professional", "developer"]).optional().describe("The templates recommended for this mode."),
        layout: z.string().optional().describe("A layout id or kind: every template on it."),
        all: z.boolean().default(false).describe("Every template."),
      },
      annotations: { readOnlyHint: true },
    },
    tool(async (args) => templateList(args))
  );

  // Prompts and the format resource, for apps without the plugin's skills (Claude Desktop).
  const RULES = "Rules: never invent a fact, number, title or date; ask the user instead. Ask before saving or overwriting any file. Fetch only URLs the user gives you.";
  const prompts = {
    build_resume: ["Build a resume", "Build a new resume, asking for the facts.", {}, () =>
      "Help me build my resume with GleamCV. Read resume_format (or example_resume) first, then ask me for my details one section at a time. Check the result with validate_resume and count_pages, and offer render_pdf when it is ready."],
    review_resume: ["Review a resume", "Critique a resume file and suggest fixes.", { path: z.string().optional().describe("The resume file. Optional.") }, ({ path }) =>
      `Review my resume${path ? ` at ${path}` : ""} as a recruiter would. Use validate_resume, count_pages and ats_check, then list the most important fixes first. Don't change the file until I say which fixes to make.`],
    tailor_resume: ["Tailor a resume to a job", "Tailor a resume to a job ad, keeping the facts.", { job_ad: z.string().describe("The job ad text."), path: z.string().optional().describe("The master resume file. Optional.") }, ({ job_ad, path }) =>
      `Tailor my resume${path ? ` (${path})` : ""} to this job ad. Run match_job_ad first, then reorder and reword what is already true to fit it; never add a skill I haven't shown. Save the copy with tailor_resume, and check it with ats_check and count_pages.\n\nJob ad:\n${job_ad}`],
    cover_letter: ["Write a cover letter", "Draft a cover letter from the resume and a job ad.", { job_ad: z.string().optional().describe("The job ad text. Optional."), path: z.string().optional().describe("The resume file. Optional.") }, ({ job_ad, path }) =>
      `Draft a cover letter from my resume${path ? ` (${path})` : ""}${job_ad ? ` for this job ad:\n${job_ad}\n\n` : ". "}Use only what the resume and I say; ask me why I want the job rather than guessing a motive. Show me the draft before saving it into the resume file.`],
  };
  for (const [name, [title, description, argsSchema, text]] of Object.entries(prompts))
    server.registerPrompt(name, { title, description, argsSchema }, (args) => ({
      messages: [{ role: "user", content: { type: "text", text: `${text(args ?? {})}\n\n${RULES}` } }],
    }));
  server.registerResource("format", "gleamcv://format", { title: "Resume file format", mimeType: "text/markdown" }, async (uri) => ({
    contents: [{ uri: uri.href, mimeType: "text/markdown", text: formatGuide() }],
  }));

  const close = server.close.bind(server);
  server.close = async () => {
    await Promise.all(editors.map((e) => e.close()));
    return close();
  };
  return server;
}
