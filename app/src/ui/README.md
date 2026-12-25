# The interface (window light)

The room (a moving picture of sun through a window), two glass bars, a left panel, the page, a section bar. `main.jsx` mounts `App.jsx`, which opens `EditorRoot` (`AppProvider` + `Shell`) or, for a share link, `SharedRoute` (the earlier read-only page, with its own styles). The earlier interface in `component/` (except `preview/`) is no longer mounted. Its tests (`component/Homepage.test.jsx` and friends) mount `Homepage` directly. When you rebuild one of its screens, delete the tests it no longer needs; the last package deletes the folder.

## Add or fill in a view

1. A view is one file in `views/`, default export a component, listed once in `registry.js` (title and a lazy loader). Every name in the brief already has a stub: replace its body, keep its name. The registry needs no edit.
2. Put the content in `ViewFrame` (`<ViewFrame title="Choose a look" dock={false} next={{ label: "Done", onClick: () => app.go("write") }}>`). The five writing screens use `WriteFrame section="skills"`, which adds "2 of 5" and the next section's button.
3. Open it with `app.go("look")` or `app.go("jobs", { id })` (params arrive as `app.params`). Back is the browser's Back (one history entry per view). Escape goes back to writing. Focus lands on the panel heading and the shell announces the title; `go(view, params, { focus: "keep" })` keeps focus where it is.
4. Test it with `mount({ initial: { view: "look" } })` from `testing.jsx` (the whole editor in jsdom; `seed()` saves a sample resume first).

Views: `start`, `write/about|experience|skills|education|more`, `look`, `check` (Save as PDF), `saved`, `import`, `connect`, `review`, `changes`, `letter`, `jobs`, `resumes`, `share`. `write` alone means the section last used.

The top-left bar's status line, which ends in a history icon, opens `changes` (Your changes: the person's own edits, each with Undo); when an AI change waits, that place says "N changes to review" and opens `review`, which goes on to `changes` once nothing is left to review. Both list the person's changes with `finish/OwnChanges.jsx`.

## `useApp()`

- The resume and every editing action from `resume/useResume.js`: `resume`, `setInfo`, `updateEntry`, `addEntry`, `removeEntry`, `moveEntry`, `undoRemove`, `addTag`, `setTheme`, `setMode`, `addSection` and the rest. Edits save themselves.
- `id`, `name`, `resumeTitle`, `library` (resumes: create, switch, rename, delete with undo; `backup`, `jsonResume`, `plainText` and `word` read the stored copy, so for the open resume pass the resume on screen as the second argument: `library.backup(id, resume)`; a full device leaves the stored copy behind), `jobs` (the applications), `review` (what an agent changed, and the person's own changes, from the change log in `useChangeLog.js`, which a reload keeps; `review.panel.ready` is false until the saved log is read), `live` and `liveAvailable` (Connect your AI).
- `audience`: `{ mode, label, choice, choices, choose(mode) }`, the answer to "What is this resume for?" (`choices` are the three cards; each has `id`, `mode`, `title`, `text`; choosing sets the mode).
- `theme`: `{ scheme, pick, set, toggle }` (light or dark; `pick` is null while following the device).
- Where we are: `view`, `params`, `section`, `go`, `moves`, `newResume()`.
- The page: `paper`, `pages`, `isLetter`, `empty`, `print()` (prints just the page), `savePdf()` (opens `check`), `previewRef`.
- `toast(text, action?)` for a plain message. Removals, an AI's edit and an undo offer one undo at a time, on their own.
- `saveState` ("saved", "stale", "memory", "failed"), `savedLine`, `saveCount` (the logo moves when it goes up).
- `safety`: `blocked`, `stale`, `lastBackup`, `backupLine`, `backupNow()`, `file` (save to a file: `supported`, `status`, `name`, `choose()`, `allow()`, `retry()`, `stop()`).

## Controls (`controls/index.jsx`)

`Button` (`variant` solid, line, quiet, danger), `TextButton`, `Field`, `Area` (grows; Ctrl or Cmd+B, I, K), `TwoUp`, `ChoiceCard` and `Choices`, `ListRow` and `Rows`, `Segmented` (a radio group), `Switch`, `ColourDots`, `Notice` (info, warn, error), `Lede`, `Subheading`, `Divider`. Text is 15.5px or more (16px in phone inputs), targets 44px or more, edges 3:1. Every field has a visible label.

**Long content must never widen the panel.** Every grid in the panel has `grid-template-columns: minmax(0, 1fr)` (a plain `1fr` or an implicit column grows to the longest unbroken text), grid and flex items that hold text have `min-width: 0`, and a `fieldset` needs `min-inline-size: 0`. Copy that when you add a list or form, and try a 100-character title at 320px wide. `Notice` takes `onClose` for a hide button.

## Tokens and glass

`tokens.css` holds every colour, radius and easing as a variable. Light and dark come from the device (`light-dark()`), and `<html data-theme="light|dark">` overrides it (`theme.js`, stored as `shortlist:theme`). Everything derives from `--h` and `--c`, which `tint.js` sets from the resume's `theme.primary`; never write a colour that is not derived from them, except a neutral shadow. `glass.css` is the one glass recipe (`.glass`, plus `.lens` on small bars). It goes solid for reduced transparency, more contrast, no `backdrop-filter` and forced colours. Mona Sans is self-hosted (`fonts/`, OFL licence beside it).

## Focus and motion

- Focus rings are 2px and always visible from the keyboard; an input's ring is a shadow so it is not clipped. Nothing traps focus. The editor comes before the page in the tab order.
- Moving between views, and choosing a section in the section bar: focus to the heading, so the next Tab is the first field. Removing a row: focus to its neighbour. Moving a row: focus stays on the same button. Opening a row that turns into a form: focus to its first field from the keyboard.
- The phone layout (panel as a sheet, section bar at the top, tools in the menu) is for windows up to 1000px wide and for screens 500px tall or less (a phone on its side); `layout.js` holds the two queries and `shell.css`, `toast.css` and `controls.css` repeat them, so change them together. Tapping the sheet handle steps it (low to half, half to tall, tall to half); dragging and the arrow keys also work. The toast sits above the section bar on a wide screen.
- Springs (`spring.js`) are interruptible and keep speed. Entrances ease out in about 0.4s; exits are faster. Under `prefers-reduced-motion` springs jump and the room draws one still frame.
- The room (`room/`) runs at half speed in the editor, holds still while someone types, stops in a hidden tab, steps its resolution down and then stops on a slow machine, and falls back to a CSS window without WebGL. `createRoom(host, options)` works without React (the landing page uses it).

## Keeping work safe (`safety/`)

An older tab that sees a newer saved copy stops saving and offers "Load the newer one" or "Keep mine" (`stale.js`; the data hooks take `locked`). `storage.js` falls back to memory and says so. `persist.js` asks the browser to keep the data after the first real edit. `backup.js` records the last backup date. `fileSave.js` saves the resume to a file with the File System Access API. Ctrl or Cmd+Z undoes what the undo toast offers, outside text fields. `Banners.jsx` shows what needs saying (storage blocked, device full, another tab's copy, the file saving) at the top of the panel, never over the page; all can be hidden except the choice between two tabs' copies, and the bar's status line keeps saying what is wrong. On a phone a new notice lifts a low sheet. The status line is short on purpose; when it is long it wraps to two lines instead of crushing the resume name.

Nothing is written until there is something to keep: `useResume`, `useJobs` and the list of resumes skip the write for an untouched empty page, so opening Start does not count as saved work (reloading `/?start` asks the question again). Any change, even choosing what the resume is for, saves.

## Starting

`start.js` decides a visit: share link, CLI hand-off, `#move=` and a live session open the editor; anything saved (a resume, a list of resumes or the oldest one-key-per-field format) opens writing; `/?start` opens the Start view; a first visit to the root goes to `welcome/` (on this computer's copy there is no landing page, so Start opens).

## The writing screens (`write/`)

- `views/start.jsx`, `write-about|experience|skills|education|projects|more.jsx` and `letter.jsx` are thin; the parts are in `write/`. `WriteFrame` takes its heading from `write/guidance.js` for the resume's audience.
- **The bar follows the audience** (`registry.js` `sectionsFor(mode)`): About you, then the places in the order that audience's page prints them, then More. Projects have a place of their own for students and tech (`sections.js` `hasProjectsPlace`); for everyone else Projects are in More. `write/projects` is a view for all audiences, so a click on the page always lands somewhere.
- `guidance.js`: per audience, a question, one line of help, and for the hard parts (`summary`, `points`, `projectText`, `highlights`, `achievements`, `letter`) two examples. `guide(key, mode)`. Examples are read-only: `Examples.jsx` has no buttons.
- `Entries.jsx` is the list of cards for any entry section (open one, add, move, remove, with focus kept); `EntrySection.jsx` has each section's fields; `Tags.jsx` is the add-one-at-a-time list; `AskAi.jsx` and `askAi.js` are "Ask your AI about this" (copies a prompt with only that part; with a live session on it says what to ask instead); `photoNote.js` words the photo note by region, each claim sourced in a code comment.
- **Peek**: `app.peek` / `app.setPeek(resume)` shows another resume on the page without saving it (Start uses it for each audience's template). `Stage` draws `app.peek ?? app.resume`.
- A card with words but no title says what it prints under (`Entries.jsx` `titleHint`; the page itself does print it, `resume/entries.js`).

### The faint example (`write/example.js`)

Sample text per audience, shown on the page for every part the person has not written (name, headline, summary, contact, experience, skills, education, and projects for students and tech). For the look package's small pictures:

- `exampleResume(mode, base?)` a whole sample resume (plain text, no mark); `exampleFor(mode)` the parts.
- `isExample(resume, part)` is true while that part would still show the sample; `exampleParts(resume)` lists them; `PARTS` names them.
- `withExample(resume)` is the copy to draw: sample strings start with an invisible mark (`MARK`, U+2063) so the page can find them. **Draw it only; never save, print, send or count it.**

How it stays out of everything else: only `Stage` calls `withExample`, and only on Start and the writing screens (not Look, Check or the letter). `Stage` then marks the sample elements `data-sample` and `aria-hidden` (the page says in a hidden note, linked from the page's region, that the grey text is an example) and makes their links inert. Storage, backups, text, Word, JSON Resume, share links and the live session all read the real resume, which never holds a sample. `print.css` hides `[data-sample]`; `Paper.jsx` hides it in the clone it measures pages with. `write/example.test.jsx` tests each.

## For the next packages

- The page (package B) should mark each section with `data-section="<id>"`; `findSection.js` prefers it and otherwise finds headings by text.
- The engine prints the letter by pushing the history entry `nav.js` keeps (`{ shortlist: { view: "letter" } }`) and sending popstate (`engine/lib/render.js`; `write/letter.test.jsx` guards the shape). Keep `.page-count` in `Stage.jsx`.
- The landing page's "Open the editor" links go to `/?start` (a first visit to the editor's root comes back to the landing page); keep that when the landing page is rebuilt (`move.test.jsx` guards it).
- Still to do in other packages, on purpose: every other stub view, the saved view's file-saving and backup controls (`useApp().safety` has them), `DESIGN.md` (it describes the earlier look), and the engine `open` test that waits for the old review buttons (`engine/test/render.test.js`, "shows what changed").
- Print is `print.css`, loaded last: only `.stage` prints. Keep it last.
