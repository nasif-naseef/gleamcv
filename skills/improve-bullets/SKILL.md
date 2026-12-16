---
name: improve-bullets
description: Rewrites weak resume bullet points as action, result and evidence, asking for missing numbers instead of guessing them. Use when the user wants stronger bullets, says their experience sounds flat, or accepts bullet fixes from a critique.
---

<!-- Generated from plugin/skills by scripts/sync-skills.js. Edit the source, then run npm run sync:skills. -->

# Improve bullet points

A strong bullet says what the person did and what changed because of it, with evidence: **action → result → number**. "Rebuilt order routing in Go; p99 latency fell from 900 ms to 120 ms" beats "Responsible for order routing".

## Rules

1. **Never invent a number, scope or result.** If a bullet needs one, ask: "Roughly how many users / how much faster / how big was the team?" Ranges and approximations the user gives are fine ("about 30%"). If they don't know, write the strongest true version without a number.
2. **Keep the meaning.** Don't upgrade "helped with" into "led". Ask if the user's role is unclear.
3. **Change the file only after the user agrees.** Show before and after first.

## Steps

1. Load the resume. If the user named bullets (or a critique listed them), work on those; otherwise pick the weakest, at most eight: duties with no outcome, vague verbs, no evidence, longer than two lines.
2. For each, find what's missing: the action, the result, the evidence. Ask for missing facts in **one** message, as a numbered list, so the user answers them together.
3. Rewrite each as one line, two at most:
   - Start with a specific verb the person would use (built, cut, launched, led, rewrote, negotiated), not "responsible for", "helped", "worked on". Keep their own words, names and numbers where they have them.
   - Put the result where it's seen, and the number in digits ("40%", "3,000 requests a second").
   - Use the job ad's words if there's a target and they're true.
   - Avoid stock phrases ("spearheaded", "leveraged", "results-driven", "proven track record"): they read as written by a tool. Read each rewrite back and ask whether it sounds like the person; if not, make it plainer.
   - Use `**bold**` sparingly, for the one figure that matters most, if at all.
4. Show a table: before, after, and what you asked or assumed. Apply the ones the user accepts.
5. Validate the file, then count pages: rewrites often change length.
