---
name: career-memory
description: Remembers a person's career facts, preferences and corrections between sessions in a local career/ folder of Markdown files, imports facts from old CVs or a LinkedIn export as unconfirmed, and keeps the memory curated. Use when the user says to remember something, corrects how their resume should be written, or asks what Shortlist knows about them.
---

<!-- Generated from plugin/skills by scripts/sync-skills.js. Edit the source, then run npm run sync:skills. -->

# Career memory

Shortlist remembers in plain Markdown files the user owns and can read, edit or delete: `career/` next to their resume. The tool itself sends nothing anywhere; the Claude you use reads the files you ask it to.

## The folder

```
career/
  MEMORY.md        the index: one line per file and per open thread, under 150 lines. Read it first.
  facts.md         achievements, numbers and stories, each with source, date and status
  preferences.md   target roles, locations, tone, words to avoid, things never to mention
  feedback.md      corrections the user made ("don't say spearheaded", "one page only")
  ads/             saved job ads: <company>-<role>.md
```

A fact line looks like this:

```
- Cut failed payments 31% with smart retries (Ledgerline, 2023) · source: user, 2026-12-06 · confirmed
```

## Rules

1. **Facts have a status.** `confirmed`: the user said it or approved it. `unconfirmed`: imported or inferred. Resume and letter writing may use confirmed facts freely; unconfirmed ones only after asking.
2. **Ask before saving**, except for direct instructions ("remember that…") and corrections, which are saved straight away (and you say so in one line).
3. **Never store** passwords, ID numbers, health, immigration status, salary or anything inside `<private>…</private>`, unless the user explicitly asks you to store that specific thing.
4. **Stay inside `career/`.** Never write memory anywhere else.
5. **Keep it short.** One line per fact. Merge duplicates instead of appending.

## Remember

Write the item into the right file, then update `MEMORY.md` if it adds a new topic or open thread. Create the folder and `MEMORY.md` on first use, after asking.

## Recall

Don't load every file. Read `MEMORY.md`, then search the files for the topic (grep or your search tool), then read only the matching lines in full.

## Import an old CV or profile

1. Read the file the user gives you (PDF, Word document, text, or a LinkedIn data export).
2. Extract each role, education entry, skill and achievement into `facts.md` as **unconfirmed**, with the source file as the source.
3. Walk the user through them in batches of about ten: confirm, correct or drop each. Mark confirmed ones.
4. Offer to build `resume.json` from the confirmed facts (build-resume skill).

## Review

When asked, or when `MEMORY.md` passes 150 lines:

- merge duplicates and near-duplicates;
- flag facts the current resume contradicts, and ask which is right;
- list unconfirmed facts older than a month, and ask to confirm or drop them;
- shorten `MEMORY.md` back under its limit.

Tell the user what changed, in a few lines.
