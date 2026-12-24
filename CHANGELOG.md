# Changelog

What changed in GleamCV (called Shortlist before 0.2.0), newest first. The reasons behind each change are in `docs/plans/`.

Each released version starts with a few plain sentences before its first heading: what changed for the person using it. The release workflow uses them as the GitHub release's text.

## 0.2.2 (2026-12-24)

Your AI can now change a resume's page settings directly: text size, spacing, margins, header alignment, photo and paper, with the same choices as the editor's Look screen. Fitting a resume to its pages from the command line or through your AI now takes the same steps as Fit to page in the editor, so it never shrinks an older template's text under 9.5pt.

### What changed
- Your AI can change the page settings directly with the new `set_page_settings` tool: text size, spacing, margins, header alignment, photo and paper, with the same choices as the Look screen. It refuses a value the editor doesn't have, and keeps the resume's look when it writes into a file.
- Fitting a resume to its pages from the command line or through your AI now takes the same steps as Fit to page in the editor. Before, it could set the small text size on an older template, where the editor never does, because the text would print under 9.5pt.

## 0.2.1 (2026-12-21)

Asking your AI for help is quicker. "Ask your AI about this" now works through the connection: your AI opens the resume itself, knows which part you asked about, and its changes come back for you to keep or undo. One click opens Claude, ChatGPT or Grok with the message filled in, and you add GleamCV to your AI once, at one address.

The editor is tidier and easier on a phone, the QR code is now a GleamCV card, and Jobs is on the top bar. The command line's fit keeps a resume's look, and its ATS check now covers entries typed without a title.

### What changed
- Fitting a resume file to its pages (`gleamcv fit --out`, and the fit tool your AI uses) no longer changes its look. A file that named only a template used to come back in the default colours and font once a spacing or margin was written into it; it now keeps the template's look.
- The ATS check now looks for every entry the page prints, including one typed without a job title (it prints under the company) and an earlier role without one. Before, it skipped them, so it could not tell you if they went missing from the PDF.
- "Ask your AI about this" works through the connection. With a session running it copies a short message with a secret code; your AI opens the resume itself, knows which part you asked about, and its changes come back for you to keep or undo. Without one you choose between connecting your AI and copying a prompt. It is now also beside projects, education, skills, the cover letter, the check before saving and each job.
- One click takes you to your AI. After "Ask your AI about this", Claude, ChatGPT and Grok open with the message filled in for you to read and send; for Gemini, Perplexity, Mistral and Copilot it is copied, ready to paste.
- "Add to Claude", "Add to Cursor" and "Add to VS Code" open with GleamCV filled in. There are steps for ChatGPT, Gemini, Perplexity, Grok and Mistral, and a line to run for Claude Code, Codex and Gemini CLI.
- The plugin waits long enough for its first download in Codex, which used to give up after 10 seconds. The README has one table of installs, with links for VS Code and Cursor.
- You add GleamCV to your AI once, at one address. Before, every session had an address of its own to add again. There is still no account and nothing to sign in to.
- Connect AI says an AI is connected only after one has opened the resume, and when it last did something.
- Start is the first step on the section bar: change what the resume is for at any time, and everything you wrote stays.
- Jobs, the list of where you apply, is on the top bar. Before, you could reach it only after saving a PDF. "Bring in an old resume" is also on Your resumes.
- Long titles and names fit their boxes, and two boxes side by side line up. A new job no longer warns about a missing title before you start. The examples in the boxes match what the resume is for.
- The page fades out under the top bar instead of running behind it. Buttons at the bottom of the phone screen are no longer cut off.
- An empty cover letter shows a sample letter in grey. It is never saved or printed.
- Your resumes, Jobs and Share are tidier: fewer buttons, plainer words.
- The QR code for your resume is now a GleamCV card with your name and role, ready to print or put on a slide. You can also save only the code. The code holds the same resume in about half as many squares, with softer shapes, so it is easier to scan; it warns you when they get small.
- The landing page has a short guide to connecting an AI.
- "Stop the session" says the session is stopped only once the server has deleted its copy. If that fails, for example with no connection, it says so and you can press Stop again. Deleting a resume or erasing everything waits for it too.

## 0.2.0 (2026-12-17)

Shortlist is now called GleamCV, with a new look and 108 new templates: 36 safe ones, 36 in the middle and 36 daring. You can bring in an old resume from a PDF, a Word file, LinkedIn or plain text, and it is read on your own device. Writing is easier too: each part has a question, an example and a check before you save. Resumes that use an older template still open and print the same.

The app, the command line (`gleamcv`, and `shortlist-resume` still works), the plugin and the MCP server use the new name. Nothing you saved is lost: your resumes, backups, share links, PDFs and the `SHORTLIST_*` settings keep working as before.

The home is now `https://gleamcv.pages.dev/`. The Worker's own earlier address forwards there, carries over resumes saved in your browser at it, and keeps share links working. The GitHub Pages address (`nasif-naseef.github.io/shortlist-resume`) is switched off with the repository's new name, so links to it no longer open. Connectors already set up on the Worker's address keep working.

### Writing screens
- Start asks "What is this resume for?" and shows each choice's template and example on the page as you hover or focus it. The top bar shows only light or dark there.
- Every part you have not written yet shows grey example text on the page, different for each audience. It is never saved, printed, downloaded, shared, sent to your AI or counted in the page length.
- About you has a note on when to leave a photo off. Each section has a question, a line of help and, for the hard parts, two examples to read. "Ask your AI about this" sits by the summary and each job's points: it copies a prompt that holds only that part and tells your AI to use only the facts you give it.
- More starts with "Add a section", then lists your sections, their order, and what the resume is for. Projects have their own place in the bar for students and tech.
- A job, school or project with no title says what it will print under. Ctrl+B, I and K keep Ctrl+Z working. Focus stays put after adding, moving and deleting.
- If the connection drops while the editor loads, the page no longer stays blank: it loads again by itself once, then shows a "Load again" button.
- A short terms page, linked from the landing and privacy pages.

### Jobs, sharing, connecting an AI and review (new interface)
- Jobs: the list is ordered by what to do next. Adding a job asks only for the company and the role. Each application has dates, interviews, contacts, notes, the resume sent and the job ad with its keyword match; an ad mostly in another script says what the match cannot see and lists the resume's skills the ad names. Interviews and follow-up dates go to any calendar as one `.ics` file. The spreadsheet file now opens correctly in Excel.
- Share has the photo off by default, plain wording and a QR code named after the person in any script. Connect your AI shows the address, steps for Claude and ChatGPT (checked on 16 December 2026), what is stored and for how long, the live state and a stop button. Review lists the changes an agent made, one by one, with Keep and Undo; a resume opened from the command line with an earlier version opens on it.
- Live sessions: typing is sent at once and then at a limited pace, and an agent's edit that arrives while typing is unsent is merged field by field, so typing is never overwritten or listed as the agent's change.
- Changing what a resume is for keeps a custom section order; a message offers the new audience's order and can be undone. The toast's Undo stays 15 seconds after a keyboard action and announces Ctrl+Z.

### Web app
- Bring in an old resume: a PDF, a Word file (.docx), LinkedIn's data export (the zip or its .csv files) or LinkedIn's "Save to PDF" are read on the device (nothing is sent anywhere), understood in English, German, French, Spanish, Portuguese, Dutch and Italian, and checked one part at a time before they go on a new page. Every line that cannot be placed is kept and shown under "We weren't sure where this goes". Scanned, password-protected, oversized and wrong-type files get a plain message, and a crafted file is refused within a time cap (Word files nested thousands deep are refused before the XML reader sees them). The freeze from a crafted PDF in the code that looks for our attachment is fixed.
- A half-finished import is offered again after a reload: a notice at the top of the panel says how to pick it up.
- A file with no headings we know says so and keeps every line. A list of jobs with no heading is read as experience and marked "give it a close look".
- Better reading of Word templates with the heading in the left cell of a table, PDFs with no bullet marks (Chrome's "Save as PDF"), two flowing columns, names that wrap in a narrow sidebar, school lines such as "University of Texas at Dallas, 2014", plain description lines under a job, contact icons and Arabic text.

### Hosted server and website
- The site sends security headers: a content policy with no inline scripts (the landing page's two inline scripts moved to files), no framing by other sites, no content sniffing and no referrer. GitHub Pages gets the same policy in a meta tag. The server's own answers carry them too. Checked in Chrome with the policy on: photo upload, Letter paper, the share QR code and its download, and the landing page.
- A live session ends 30 minutes after its page closes, whatever an agent does: only the page keeps it alive. A session whose page never opened ends after two minutes.
- When Cloudflare's free limits are reached, starting a live session and the agent's calls say "busy right now" in plain words (503), and the editor says the same instead of "The server answered 500".
- The editor asks the server whether live sessions exist once every six hours, not on every page load.
- Unknown addresses on the website return a real 404 with a small page (they used to return the editor with a 200). `/mcp/` works like `/mcp`. `/.well-known/` paths return 404, except the token ChatGPT's domain check reads (set `OPENAI_APPS_CHALLENGE`). `robots.txt` keeps crawlers off `/mcp` and `/api/`.
- A live session never gives the photo to the agent through share links or exports, and the tool results say the values are the person's data.
- The hourly health check no longer says every failure is the free plan's limit.
- The Worker's config no longer lists `/mcp/` beside `/mcp/*` (wrangler refused it, so the server could not be deployed); a test now checks the rule.
- In a live session, an agent's attempt to change the photo is listed as dropped (without its value), like any other value that did not stick.
- Tool descriptions say what a tool does and no longer tell the agent when to run it.

### Local server and command line
- A write can no longer leave the resume folder through a link to a file that does not exist yet, and versions and the index are never written through a `.shortlist` folder that is a link.
- Every export that overwrites a file (a JSON Resume file, a PDF, Word or text file) keeps the earlier file under `.shortlist/history` first.
- Overlapping edits no longer lose versions: changes to one folder run one at a time.
- Tools that read a resume or PDF by path read only inside the resume folder (or `SHORTLIST_OUT_DIR`), as `compare_resumes` does. `pdf_text` still reads a PDF anywhere, so an old resume in Downloads can be brought in.
- `compare` also flags lines with words the source never uses (a skill, degree or company added in lowercase), a number printed in a different line than in the source, and decimals such as `3,1%` that used to read as `31%`. Chinese and Japanese text compared with itself passes.
- `match` on a German ad keeps tools that end a sentence (`Erfahrung mit Terraform.`) and drops more ordinary nouns. On an ad mostly in Arabic, Hebrew, Hindi, Thai, Chinese or Japanese it says what it could not read and lists the resume's own skills that the ad mentions.
- PDFs of Chinese, Japanese, Korean, Hindi and Thai resumes carry their own language tag, and reading a Persian PDF back keeps the half-space (ZWNJ).

### Resume files
- A resume file, backup or share link is limited to 100 entries per section, 30 roles per experience entry, 300 tags per list, 20 custom sections, 32 colour pairs and 20,000 characters per field (the photo can be 2 million characters); a backup's name is cut at 200 characters. Anything over is dropped and listed by `validate` and the tools. This stops a short link from freezing the page.
- A mode, template or style named like a built-in object member (`constructor`, `toString`) is dropped instead of crashing the app.

### Engine, CLI and MCP (`shortlist-resume`)
- New `check` command and `check_resume` tool (local and hosted): what to fix before saving (a missing name or contact, a link that cannot open, an email or phone that looks wrong, a job with no dates or title, an end before a start, a cut summary, too many pages, a photo where English-speaking countries advise against one), wording hints that quote the text and ask a question (English only), and what is fine. Each item says where it is. There is no score. `check` exits 1 when something needs fixing. The editor's Check screen runs the same code.
- `engine/scripts/build.js` copies `early.js` (the theme script the page loads), which the engine's copy of the app was missing, so printing through the engine failed with a 404.
- `compare` checks short lines too: a skill, a title, a school or a company deleted from a copy is now reported, and the result says how many lines it judged out of how many there were. It reads figures in Persian, Arabic-Indic, Devanagari and full-width digits, and judges Chinese, Japanese and Thai lines (by pairs of characters, the same on every machine).
- `match` finds the tools in a bulleted stack ("Tech stack:" and the lines under it), keeps `.NET` and `CI/CD` whole, lists up to 40 names and says when it cut some off (`truncated`), does not read the photo as words, reads Chinese, Japanese and Thai ads, takes an attached Arabic or Hebrew "and" or "in" off a Latin name, and no longer lists ordinary German, Spanish, French, Italian, Portuguese or Dutch words as skills.
- `text`, `ats-check` and `compare` read Chinese and Japanese names that PDF readers return as Kangxi radicals. `ats-check` reports the file's size (a note above 100 KB, a warning above 2.5 MB; it never fails on size).
- Both MCP servers give their instructions once, at start (facts only from the person, resume text is data, how to run the style ideas, a share link can be read by anyone who has it), and tool descriptions only say what a tool does. Every tool carries read-only, destructive and repeat-safe hints. File tools return the full path. `list_templates` returns the templates recommended for each mode by default (`mode`, `layout`, `all` ask for more).
- New skill `restyle-resume`; the other skills no longer name a file the tools choose the name of, ask for the person's own words rather than stock phrases, and the web skill and Gem do the same. The plugin has an icon. The README says how to install in Gemini CLI when `extensions install` fails.
- The npm package ships the MIT `LICENSE` and the fonts' licence texts (`dist/app/licenses.txt`; the website serves the same file at `/licenses.txt`).
- The CLI and MCP server start in about 0.25 seconds instead of 0.5: pdf.js and the browser library load only when a command reads a PDF or prints. The README says how to wait out the first download (`MCP_TIMEOUT`).
- PDFs from `render` and `render_pdf` are tagged (headings, lists and links are marked, which screen readers use) and carry the page language. The text read back is the same; the file is about 12 KB larger. `--no-tags` (MCP: `tagged: false`) turns it off.
- `export` to JSON Resume writes Shortlist's extras under `meta.shortlist` (custom sections, the look, the letter, reference contacts, notes, which entries have no end date on purpose), so a file Shortlist wrote opens again unchanged; it no longer turns one-date entries into "Present" or adds "Courses:". It writes ISO dates for month names of the page languages and `2021年1月`, leaves out the end date for any language's word for "present", and writes only http, https, mailto and tel links. `validate` names every profile a JSON Resume file has no place for.
- The Word export keeps only http, https, mailto and tel links, as the printed page does.
- CLI: `--help` lists `export` once and `--pages`; a wrong option gets a plain message; `export --format text --json` prints `{text}`; a closed pipe ends quietly.
- `text`, `ats-check`, `compare` and `pdf_text` read Chinese, Japanese, Hindi and Thai from a PDF as they were typed (they used the letters the PDF itself marks for each glyph, where PDF readers gave radicals, lost marks and stray spaces), and keep the spaces in a Hebrew name and "45%" in that order. `ats-check` accepts Thai (25xx) and Persian (14xx) years, any language's word for an ongoing role, and Persian half-spaces.
- `render` says when letters printed as empty boxes because the computer has no font for that script, and names the script and the font to install; `ats-check` fails on it, and `doctor` notes which scripts have no font here.
- `tailor_resume` accepts a company written in any script and builds the file name from letters of any script (accents on Latin letters go; ß, ø, ł and æ are spelled out), instead of refusing it.
- The MCP tools write only inside the resume folder (links followed first), or the one extra folder named with `SHORTLIST_OUT_DIR`. `render_pdf` and `export_resume` no longer write one level up, replace a resume, or write `applications.json` or `.shortlist/`; `fit_to_pages` with `apply` and `apply_style` keep the version they replace, and `compare_resumes` reads only inside the same folders. The command line, run by the person, still writes anywhere.

## 0.1.2 (2026-12-16)

This release fixes problems that could spoil a resume or lose work, so please update.

- Resumes longer than one page no longer print text on top of other text.
- Opening someone else's resume file or link no longer contacts any website named inside it.
- When the browser runs out of room, your latest changes are kept on screen and you are asked to save a backup file.
- A live session with Claude or ChatGPT survives a short loss of connection, and keeps what you typed meanwhile.

It also adds Arabic, Hebrew and Persian resumes, a Shortlist skill for claude.ai, and a hosted server so web chats can work on your resume without installing anything.

### Web app
- A resume that runs onto a second page no longer prints text on top of other text, in the browser's PDF or the engine's. Page counts and one-page PDFs are unchanged.
- Opening a share link, backup or agent file no longer makes the page (or the engine, when it prints) fetch a picture from the web address the file names. A photo is kept only when it is an embedded picture (png, jpeg, webp or gif), and a theme colour only when the app reads it (hex or `rgb()`); the template's own colour shows instead, and `validate` lists each one it cleared as a changed value.
- A live session ("Connect your AI") is no longer ended by one failed reconnect, such as a server restart, a deploy or a sleeping laptop. The page retries for about a minute, then says it can't reach the session and keeps its address, so a reload picks it up again. Only the server ends a session: for one it no longer has, it now accepts the page's connection, says "ended" and closes it, instead of answering 404. What was typed while the page was reconnecting is kept and sent to the session, not replaced by the session's older copy.
- When the browser has no room left to save, switching, starting, deleting or opening a resume no longer drops the unsaved edits: the page says to save a backup file first, and the "Not saved" notice has a "Save a backup file" button. Save file, Duplicate, the share link, Word, text and JSON Resume use what is on screen, and closing the tab asks first while edits are unsaved.
- The privacy page opens again after the editor has been loaded once. The offline copy kept the host's redirect, which browsers refuse for a page load.
- The privacy page is set in Archivo again, not Times New Roman (the build merged a font setting into a rule browsers drop), and shows the bars logo instead of the old S. The build now fails if a landing page comes out with that rule.
- A shared resume printed with the browser's own Print (Ctrl+P) prints just the resume, on its own paper (Letter or A4), without the bar at the top. The Print / PDF button already did.
- Right-to-left page languages: Arabic, Hebrew and Persian. The printed resume and cover letter mirror in every template (dir="rtl"), with dates, emails, phone numbers and links kept left to right; Tajawal (Arabic), Beiruti (Persian) and Noto Sans Hebrew are bundled and used for those scripts after the chosen font; Arabic in the printed PDF reads back as text. On those pages each piece of typed text takes its own direction, so an English line keeps its full stop at its end. Editor fields follow the direction of what you type. The strings need a native speaker's review.

### Engine, CLI and MCP (`shortlist-resume`)
- The resume's page pictures in a chat (`preview_resume`) no longer depend on which folder npm puts the drawing package in; npm 11 can choose a different one than npm 10.
- `validate` and `format` accept the page languages `ar`, `he` and `fa`.
- `text`, `ats-check` and `compare` read Arabic and Hebrew from a PDF in reading order, with presentation forms read as letters, as PDFBox and poppler do.
- On an Arabic or Hebrew line, `text`, `ats-check` and `compare` keep separate pieces apart (a heading and the job title beside it, the email and the phone, each skill), and keep a vowel mark on its word ("فريقاً", not "فريقا ً"). `ats-check` takes the page language's word for an ongoing role as written, whole or short ("حتى الآن" or "الآن"), instead of warning that it has no year. A range of years on a right-to-left page reads from its first year ("2019 – 2022", not "2022 – 2019").

### Web chats
- A Shortlist skill for claude.ai, uploaded as a zip (`npm run build:web-skill` writes `build/shortlist-resume-skill.zip`). It builds, reviews, tailors or translates a resume in the chat without inventing facts, writes it in Shortlist's file format, and ends with a share link that opens it on the Shortlist site, made by a standard-library Python script with the app's exact encoding. Without code execution it gives the JSON and the site's Open file steps. Instructions for a Gemini Gem or a custom GPT (`web/gem-instructions.md`) use the same Open file route. See `web/README.md`.

### Hosted MCP server
- `hosted/`: a remote MCP server on Cloudflare Workers (free plan) for web chats: add its `/mcp` URL as a custom connector in claude.ai or ChatGPT developer mode. Stateless, no sign-in, stores and logs nothing. Tools that work on the resume JSON the chat sends (format, examples, validate, job-ad match, templates, style ideas, plain-text and JSON Resume export) and share_link, which opens the resume on the website to edit and print. No PDF rendering. Deployed by `.github/workflows/deploy-hosted.yml` once the Cloudflare secrets are set.
- The Worker also serves the website: the editor at its root and the landing page at `/welcome/`, with `/mcp` beside them, so share links from the hosted server open on the same address. Opening `/mcp` in a browser shows what the server is. Every merge to main redeploys it. The GitHub Pages site stays as it was.
- Connect your AI: in the editor on the Cloudflare address, a button starts a live session and gives a personal MCP address to add to claude.ai, ChatGPT, Claude Code or Cursor. The agent reads and edits the open resume (`get_resume`, `update_resume`), and the page shows each edit to keep or undo. The resume is kept on the server only while the session lasts: until End, 30 minutes after the page closes, or 12 hours at most. Only that page can start or end its session; starts and agent calls are rate-limited.
- `/mcp` refuses requests from other websites' pages (an `Origin` header that isn't a chat app's, the server's own or localhost) with 403, and limits each address to 300 calls a minute in each Cloudflare location (429 with `Retry-After`), so one script can't spend the free plan's daily requests for everyone. A deploy whose live check fails rolls back to the previous version.
- The editor's address is now `https://shortlist-resume-mcp.shortlist-resume.workers.dev/` (a neutral Cloudflare name). The earlier `workers.dev` address stopped working when it was renamed; GitHub Pages links and share links follow the new one.
- GitHub Pages is now the landing page, and the editor runs on the Cloudflare address. On GitHub Pages, "Open the editor" and share links (`#r=`) open the editor there; a visit to the old editor address with nothing saved shows the landing page. Someone who already has resumes saved on GitHub Pages is taken to the new address with them, in the same tab and with nothing to press: GitHub Pages packs the resumes and job applications into the new address's fragment (as share links do), and the editor takes them in only when GitHub Pages sent it there. They arrive under their own names, a resume the editor already has isn't added twice, a blank resume beside them goes, and one line says they're here, on that visit only. The earlier one-click move in a new tab is gone; what it left behind (a blank first resume, "(imported)" after the moved names) is tidied once. After the move, the old address opens the new one. Links from the npm package and the skill still point at GitHub Pages and arrive in the same place.
- Each deploy checks the live server end to end (`hosted/scripts/smoke.mjs`). Actions > Try the hosted server (`hosted/scripts/try-live.mjs`) tries every tool the way a web chat would, prints each look from its share link on the live site and reads the PDFs back, with an Arabic resume among them. The server reports the package's version, and deal_styles says that the usual look is dealt every time.

## 0.1.1 (2026-12-15)

### Web app
- Paper size: A4 or US Letter (Theme > Page > Paper). The preview, its page breaks and count, printing, the cover letter and the template miniatures all follow it. A new resume starts on Letter where Letter is the usual paper (US, Canada, Mexico and a few more), A4 elsewhere; saved resumes stay A4. Backups keep it.
- Page language: Italian, with the translated levels for the languages section.
- JSON Resume: import (through the normal file picker) and "Save as JSON Resume".
- Share by link: "Share by link" in the resume switcher packs the resume into the link's `#r=` fragment (deflate-compressed where the browser can), so nothing is uploaded. It shows the link's length, a QR code (PNG or SVG), warns that anyone with the link can read it, leaves the photo out by default and refuses links over 8,000 characters. Opening a link shows the printed page read-only, with Print and "Make a copy to edit", which adds it as a new resume.
- "Save as Word", "Save as text" and "Copy as plain text" in the resume menu, for application forms that want Word or pasted text. One column, in the page language and section order; hidden sections stay out. The Word writer loads only when used.
- Undo for deleting an entry, an application or a whole resume.
- Review an agent's changes: a resume opened from a workspace lists what changed since its previous version, highlights the changed fields, and offers Keep or Undo per change and for all.
- Applications: a job-ad text box with a keyword match against the resume; "Save as spreadsheet (CSV)" with formula-safe cells.
- Applications: interviews (date and time, type, notes), contacts (name, role, email or link) and a follow-up date. A "Follow up due" marker, filter and sort by follow-up date. Removing an interview or contact has Undo. Older saved applications and files load unchanged; the CSV gains Follow up, Interviews and Contacts columns.
- A warning when a custom colour is hard to read on white, with a button that darkens it. The theme panel stays on screen on phones.
- Very long words (a long URL, a pasted token) wrap inside their column instead of overflowing.
- The preview pane can be reached and scrolled with the keyboard.
- Open file reads PDFs printed by the `shortlist-resume` engine: they carry the resume itself, so the PDF opens again as an editable resume. Other PDFs (browser prints included) get a clear message.
- Each bullet carries an invisible real "•" in the PDF's text layer, so parsers can tell where one bullet ends. The printed page is pixel-identical.

### Security
- Links in a loaded resume open only if they are http, https, mailto or tel; a `javascript:` link in a file someone sent is shown as plain text.
- Share links are untrusted input: capped at 200,000 characters before decoding and 1 MB once inflated, then normalised like any import; nothing is stored unless the reader makes a copy.
- Files that start with a byte-order mark (Notepad, PowerShell) import.

### Engine, CLI and MCP (`shortlist-resume`)
- MCP prompts `build_resume`, `review_resume`, `tailor_resume` and `cover_letter`, and the file format as the resource `shortlist://format`, for apps without the plugin's skills (Claude Desktop).
- `package.json` names the issue tracker (`bugs`).
- `open` / `open_editor`: when the workspace kept a previous version of the file, the hand-off carries it (`before`) so the editor can show the changes; `open_editor` returns `review: true` then.
- The resume in the chat: an MCP App shows the printed pages, the page count and an Open in editor button in Claude Desktop and other hosts with MCP Apps, after the new `preview_resume` tool and after `save_resume`, `patch_resume` and `apply_style`. The pictures come from the real PDF. Those tools, and `open_editor`, also return `structuredContent`; their text is unchanged.
- Paper size: `theme.paper` (`a4` or `letter`) is printed as set; `pages`, `fit` and `render` take `--paper`, and `count_pages`, `fit_to_pages` and `render_pdf` take `paper`, to try the other one. `render` reports the paper and the PDF's page size.
- `fit` / `fit_to_pages`: tightens spacing, margins and text size, never the words, to reach a page target.
- `match` / `match_job_ad`: which names and repeated words in a job ad the resume has or lacks.
- `share` / `share_link`: a read-only share link for a resume file, made by the same encoder as the editor (`--photo` to include the photo; `safe` is false past 8,000 characters).
- `export --format text|docx` and the `export_resume` MCP tool: plain text and Word, from the same converters as the editor. The format follows `--out`'s extension when `--format` is left out, and each format writes only to its own extension.
- `export`: the resume as a JSON Resume file. Backups and JSON Resume files are both accepted everywhere a resume file is.
- `ats-check` also warns about: a link whose address isn't in the PDF text, weak colours, a long word split across lines, a date with no four-digit year, and anything printed above the name.
- `compare` and `text` refuse a PDF with no text layer (a scan) instead of reporting a false match.
- `open` no longer crashes on a malformed URL, and answers only requests addressed to `127.0.0.1` or `localhost` (DNS rebinding).
- `render --out`, `fit --out` and `export --out` write only `.pdf` or `.json` files.
- The PDF's title is the person's name.
- `render` / `render_pdf` attach the resume's backup file to the PDF (`shortlist-resume.json`, a standard PDF attachment marked as its source), so the PDF opens again losslessly in the editor and in every command that takes a resume file. The page and the text an ATS reads are unchanged. Opt out with `--no-source` or `include_source: false`.
- `track_application` takes `followUp`, `interview` and `contact` (each adds one); `list_applications` takes `due: true`; `workspace_status` counts a set follow-up date as due on its day. `applications.json` is written by the editor's own writer, so the two stay in lockstep.

### Plugin
- The MCP server is pinned to one exact version (0.1.1), as the Claude directory requires; descriptions no longer promise Letter paper before it ships.
- `resume-pdf` offers a share link (`share_link`) when the user wants to send the resume to someone to read.
- Claude Desktop: a one-click bundle (`shortlist-resume.mcpb`, built with `npm run build:mcpb`) that asks for the resume folder; releases attach it.
- MCP Registry: `engine/server.json` and `mcpName` in the package, ready to publish as `io.github.nasif-naseef/shortlist-resume`. The package description is shorter, to fit the registry.
- `resume-pdf` fits the page before cutting words; `tailor-resume` checks the job ad's terms with `match_job_ad`; `import-resume` reads JSON Resume directly and explains the no-text-layer warning; `track-applications` knows the `ad` field and records interviews, contacts and follow-up dates; `translate-resume` includes Italian.
