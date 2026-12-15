# Reviewing an agent's changes in the editor (2026-12-15)

Agents change resumes through the workspace tools (`save_resume`, `patch_resume`, `tailor_resume`), which keep every earlier version. When the person opened the result in the editor they saw only the new resume, with no way to tell what the agent did. Now the editor lists each change against the previous version, highlights it, and offers Keep or Undo.

## What was built

- `app/src/resume/review.js`: `diffResumes(before, after)`, `revertChange`, `revertAll`, `changedPlaces`. Pure, unit-tested.
- The hand-off: `openInEditor` reads the file's newest version from `.shortlist/history` (`previousVersion`) and adds it as `before` to `window.__SHORTLIST_IMPORT__`. `consumeHandoff` stores it beside the new resume under `shortlist:review:<id>` as `{before, kept}`.
- `component/review/ReviewChanges.jsx` above the form; `ReviewContext` marks changed fields and entry cards.

## Decisions

- **The previous version, not the master.** The review compares with what the last save replaced, which is what the agent just did. A tailored copy's first save has no previous version, so it opens as before.
- **No `before`, no change in behaviour.** The hand-off contract stays `{id, text}`; `before` is optional, and one that can't be read is ignored.
- **Matching:** entries by position (resumes have no entry ids), custom sections by id, bullets by line number, tags by text, sections' order as one change and hidden/added/new-page per section, theme per key. Simple and predictable; a reordered list shows as several changed entries, which Undo all still puts back exactly.
- **Undo is per change and only that change.** A bullet's Undo replaces that line in the current text, so other edits (the agent's or the person's) stay. Undo all takes changes back last first so positions stay right. Each Undo can be undone from the existing toast.
- **Never auto-discard.** The review is stored and survives reloads; it ends only when every change is kept or undone (or the resume is deleted; undoing the delete brings it back). The list is computed live, so a change the person edits back by hand drops out on its own.
- **No new storage key for resumes.** The review sits under its own key; the resume and backup formats are unchanged.
