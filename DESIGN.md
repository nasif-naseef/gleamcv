---
name: Shortlist
description: One look for everyone, called window light. A resume page on a desk, lit by sun through a window that moves a little, tinted by the resume's own colour.
colour:
  hue: "--h (0 to 360), set from the resume's main colour; the default is 232"
  chroma: "--c (0 to 0.125), how much colour; the default is 0.115"
type:
  face: "Mona Sans (SIL OFL 1.1), self-hosted, variable width 75 to 125 and weight 200 to 900"
  headings: "108% wide, weight 560, tracking -0.028em"
---

# Design System: Shortlist

The contract is in `docs/plans/2026-12-16-window-light.md`. The approved prototype is `designs/window-light/` (open its HTML in Chrome; `pictures/` shows each screen). The code is in `app/src/ui/` (tokens, glass, the room, the shell) and `app/welcome/` (the landing and privacy pages). This file says what is true of them. If they disagree with this file, fix whichever is wrong and say so in the plan's log.

## Overview

A nervous first-timer opens Shortlist, answers one question, writes one section at a time beside their real page, and saves a PDF they are proud of. The tool is calm and plain. The page is the hero: the sheet is drawn at its real size with its real page breaks, because the preview is the PDF.

There is **one look**. It used to change with the audience mode (student, professional, developer); it no longer does. `resume.mode` stays in the data and still sets section order, writing hints and the suggested template, but nothing in the interface changes colour or shape with it. There is no theme or background setting.

## The room

Behind everything is one picture: sun through a window onto a desk, leaves moving in the light. It is drawn by one small WebGL canvas (`app/src/ui/room/`), with a CSS window as the picture when WebGL is missing.

- It takes its colour from `--h` and `--c`, which the shell sets from the resume's main colour. Changing the colour spreads from where it was clicked over 0.7 seconds.
- It runs at about 30 frames a second. It runs at half speed in the editor, holds still while someone types, stops in a hidden tab, and is a still picture with reduced motion or on a machine that cannot keep up. It starts after the page is usable, never before.
- The landing page opens dark. In the editor, light or dark follows the device until a person picks one (`shortlist:theme`).

## Colour

Everything derives from `--h` and `--c`, in OKLCH, with `light-dark()` choosing between the two schemes in `app/src/ui/tokens.css`. Neutral ink, one accent.

- **Ink** and **ink 2**: at least 4.5:1 against the brightest thing that can sit behind them (checked in `tokens.test.js`). **Edge** (the border of a control): 3:1.
- **Accent**: fills the one primary button on a screen and marks focus; accent text on glass uses `--acc-ink`.
- Never gradients as decoration, never a coloured shadow, never a glow inside glass.

## Type

Mona Sans only, in the app and on the landing page. The printed page has its own faces (`app/src/looks/faces.js`); they never reach the interface.

- Headings: 108% wide, weight 560, tracking -0.028em, balanced.
- Text: 15.5px or larger in panels, 16px in inputs on a phone (smaller makes iOS zoom).
- Plain words, a question where a question helps, never a blank label. No em dashes. No "ATS score" and no other score.

## Glass

One recipe (`app/src/ui/glass.css`): 74% solid in light, 80% in dark, blur 16px, a one pixel edge lit from the top left, a neutral shadow, nothing glowing inside.

- Glass is for what floats: the top bars, the panel, the floating question and colour tray on the landing page. Flat cards (privacy answers, the landing page's closing cards) are solid.
- Bent-light edges (`.lens`) are for small bars only, never the editing panel, never on a phone.
- Glass turns solid when the device asks for less transparency or more contrast, when it cannot blur, and in forced colours.

## Motion

Springs that can be interrupted; entering takes 460 ms or less. A press scales to 0.965. Reduced motion removes movement and keeps fades and colour changes, which explain state. Keyboard-initiated actions never animate.

## The landing page

About five parts and under about 600 words, in plain HTML and CSS with one script file and no framework. Text is visible before the background starts.

1. The promise, a Start button, a sample page that tips up as you scroll, a question that edits it for real, and a tray of colours.
2. A moving row of real templates, drawn from the sample resume in the visitor's colour (`npm run landing:row`).
3. "Your AI can help, if you want it to": optional.
4. "What we store, and what we never see": the browser, share links, and the one server copy in a live AI session, with its 30 minutes.
5. A closing Start.

The menu is Templates, Connect AI and Privacy. Never invented users, quotes, logos or numbers. The privacy page is one screen of plain answers, then the detail. The shared-resume page (what a share link opens) is the resume, **Save as PDF**, **Make a copy to edit**, and one quiet line on what Shortlist is.

## Touch, focus, keyboard

Touch targets 44px or more. Focus is always visible, in forced colours too. Every control is reachable by keyboard. Screen-reader names on everything with no text. Right-to-left pages mirror: use logical CSS properties (`inline-start`, not `left`) on the printed page and in new interface code.

## The printed page

Templates are hand-picked sets of print-tested parts (`app/src/looks/`, its README has the rules). Older templates stay as they were, hidden from the gallery but opened and printed unchanged. Print colours need `print-color-adjust: exact`. A template is safe when it keeps text in reading order, real text, 4.5:1 contrast, and works with no photo, long names, one job, three pages and Arabic.

## Do

- Show the real page, and let a change in colour change the whole room.
- Say what is stored and where, in the words of the privacy page.
- Keep one primary action on a screen.

## Do not

- Stock glass cards with white inner highlights, gradients as decoration, pills everywhere, numbered eyebrows, emoji.
- A scoreboard, a pass rate, "beats ATS", or any number we cannot back.
- A second look, a background setting, or a mode that restyles the interface.
