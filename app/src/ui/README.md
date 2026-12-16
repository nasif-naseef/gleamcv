# The interface (window light)

The room (a moving picture of sun through a window), two glass bars, a left panel, the page, a section bar. `main.jsx` mounts `App.jsx`, which opens `EditorRoot` (`AppProvider` + `Shell`) or, for a share link, `SharedRoute` (the earlier read-only page, with its own styles). The earlier interface in `component/` (except `preview/`) is no longer mounted. Its tests (`component/Homepage.test.jsx` and friends) mount `Homepage` directly. When you rebuild one of its screens, delete the tests it no longer needs; the last package deletes the folder.

## Add or fill in a view

1. A view is one file in `views/`, default export a component, listed once in `registry.js` (title and a lazy loader). Every name in the brief already has a stub: replace its body, keep its name. The registry needs no edit.
2. Put the content in `ViewFrame` (`<ViewFrame title="Choose a look" dock={false} next={{ label: "Done", onClick: () => app.go("write") }}>`). The five writing screens use `WriteFrame section="skills"`, which adds "2 of 5" and the next section's button.
3. Open it with `app.go("look")` or `app.go("jobs", { id })` (params arrive as `app.params`). Back is the browser's Back (one history entry per view). Escape goes back to writing. Focus lands on the panel heading and the shell announces the title; `go(view, params, { focus: "keep" })` keeps focus where it is.
4. Test it with `mount({ initial: { view: "look" } })` from `testing.jsx` (the whole editor in jsdom; `seed()` saves a sample resume first).

Views: `start`, `write/about|experience|skills|education|more`, `look`, `check` (Save as PDF), `saved`, `import`, `connect`, `review`, `letter`, `jobs`, `resumes`, `share`. `write` alone means the section last used.

## `useApp()`

- The resume and every editing action from `resume/useResume.js`: `resume`, `setInfo`, `updateEntry`, `addEntry`, `removeEntry`, `moveEntry`, `undoRemove`, `addTag`, `setTheme`, `setMode`, `addSection` and the rest. Edits save themselves.
- `id`, `name`, `resumeTitle`, `library` (resumes: create, switch, rename, delete with undo), `jobs` (the applications), `review` (what an agent changed), `live` and `liveAvailable` (Connect your AI).
- `audience`: `{ mode, label, choice, choices, choose(mode) }`, the answer to "What is this resume for?" (`choices` are the three cards; each has `id`, `mode`, `title`, `text`; choosing sets the mode).
- `theme`: `{ scheme, pick, set, toggle }` (light or dark; `pick` is null while following the device).
- Where we are: `view`, `params`, `section`, `go`, `moves`, `newResume()`.
- The page: `paper`, `pages`, `isLetter`, `empty`, `print()` (prints just the page), `savePdf()` (opens `check`), `previewRef`.
- `toast(text, action?)` for a plain message. Removals offer one undo at a time, on their own.
- `saveState` ("saved", "stale", "memory", "failed"), `savedLine`, `saveCount` (the logo moves when it goes up).
- `safety`: `blocked`, `stale`, `lastBackup`, `backupLine`, `backupNow()`, `file` (save to a file: `supported`, `status`, `name`, `choose()`, `allow()`, `retry()`, `stop()`).

## Controls (`controls/index.jsx`)

`Button` (`variant` solid, line, quiet, danger), `TextButton`, `Field`, `Area` (grows; Ctrl or Cmd+B, I, K), `TwoUp`, `ChoiceCard` and `Choices`, `ListRow` and `Rows`, `Segmented` (a radio group), `Switch`, `ColourDots`, `Notice` (info, warn, error), `Lede`, `Subheading`, `Divider`. Text is 15.5px or more (16px in phone inputs), targets 44px or more, edges 3:1. Every field has a visible label.

## Tokens and glass

`tokens.css` holds every colour, radius and easing as a variable. Light and dark come from the device (`light-dark()`), and `<html data-theme="light|dark">` overrides it (`theme.js`, stored as `shortlist:theme`). Everything derives from `--h` and `--c`, which `tint.js` sets from the resume's `theme.primary`; never write a colour that is not derived from them, except a neutral shadow. `glass.css` is the one glass recipe (`.glass`, plus `.lens` on small bars). It goes solid for reduced transparency, more contrast, no `backdrop-filter` and forced colours. Mona Sans is self-hosted (`fonts/`, OFL licence beside it).

## Focus and motion

- Focus rings are 2px and always visible from the keyboard; an input's ring is a shadow so it is not clipped. Nothing traps focus. The editor comes before the page in the tab order.
- Moving between views: focus to the heading. Removing a row: focus to its neighbour. Moving a row: focus stays on the same button.
- Springs (`spring.js`) are interruptible and keep speed. Entrances ease out in about 0.4s; exits are faster. Under `prefers-reduced-motion` springs jump and the room draws one still frame.
- The room (`room/`) runs at half speed in the editor, holds still while someone types, stops in a hidden tab, steps its resolution down and then stops on a slow machine, and falls back to a CSS window without WebGL. `createRoom(host, options)` works without React (the landing page uses it).

## Keeping work safe (`safety/`)

An older tab that sees a newer saved copy stops saving and offers "Load the newer one" or "Keep mine" (`stale.js`; the data hooks take `locked`). `storage.js` falls back to memory and says so. `persist.js` asks the browser to keep the data after the first real edit. `backup.js` records the last backup date. `fileSave.js` saves the resume to a file with the File System Access API. Ctrl or Cmd+Z undoes the last removal outside text fields.

## Starting

`start.js` decides a visit: share link, CLI hand-off, `#move=` and a live session open the editor; anything saved opens writing; `/?start` opens the Start view; a first visit to the root goes to `welcome/` (on this computer's copy there is no landing page, so Start opens).

## For the next packages

- The page (package B) should mark each section with `data-section="<id>"`; `findSection.js` prefers it and otherwise finds headings by text.
- The engine still clicks `.doc-switch button` "Cover letter" to print a letter and waits for `.page-count`. The letter is now the `letter` view; update `engine/lib/render.js` to open it (`.page-count` is kept in `Stage.jsx`).
- The landing page's "Open the editor" links go to `/?start` (a first visit to the editor's root comes back to the landing page); keep that when the landing page is rebuilt (`move.test.jsx` guards it).
- Print is `print.css`, loaded last: only `.stage` prints. Keep it last.
