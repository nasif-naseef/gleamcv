---
name: Shortlist
description: One application form, filled in three hands. The look follows the audience mode; the structure never moves.
colors:
  dev-ink: "#0b0b0b"
  dev-form: "#f7f7f7"
  dev-tray: "#e4e4e4"
  dev-cell-rule: "#9e9e9e"
  dev-signal: "#ff5a1f"
  dev-signal-ink: "#c2410c"
  pro-ink: "#0b0b0c"
  pro-ink-2: "#4b4b50"
  pro-ink-3: "#6a6a70"
  pro-surface: "#ffffff"
  pro-canvas: "#f4f4f4"
  pro-hairline: "#ebebec"
  pro-hairline-strong: "#d9d9dc"
  pro-cell-rule: "#c6c6cb"
  pro-saved: "#1a7f37"
  stu-ink: "#0a0a0a"
  stu-ink-3: "#5e5e5e"
  stu-form: "#f8f8f8"
  stu-sage: "#cdd6c6"
  stu-green: "#1f6b3a"
  stu-mint: "#d2e1d8"
  stu-mint-wash: "#e6efea"
  stu-tonal: "#bcd3c4"
  stu-mint-ink: "#17522c"
  stu-cell-rule: "#bfc8bb"
  stu-rose: "#9a1f33"
  danger: "#b3261e"
  paper: "#ffffff"
  brand-ink: "#111216"
  brand-ink-2: "#4a4d55"
  brand-desk: "#eceef1"
  brand-rule: "#d6d9de"
typography:
  brand-display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(32px, 7vw, 96px)"
    fontWeight: 660
    fontStretch: "112%-125%"
    letterSpacing: "-0.02em"
  brand-body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.5
  dev-ui:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "tnum"
  dev-title:
    fontFamily: "Public Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(24px, 2.2vw, 30px)"
    fontWeight: 750
    letterSpacing: "-0.015em"
  pro-ui:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
  pro-title:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(24px, 2.2vw, 30px)"
    fontWeight: 600
    letterSpacing: "-0.025em"
  pro-meta:
    fontFamily: "Geist Mono Variable, ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 500
  stu-ui:
    fontFamily: "Funnel Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
  stu-title:
    fontFamily: "Funnel Display, Funnel Sans, sans-serif"
    fontSize: "clamp(24px, 2.2vw, 30px)"
    fontWeight: 600
    letterSpacing: "-0.02em"
  label:
    fontSize: "12px"
    fontWeight: 600
  meta:
    fontSize: "11px"
    fontWeight: 600
  small:
    fontSize: "12.5px"
  ui-sm:
    fontSize: "13px"
  button:
    fontSize: "13.5px"
    fontWeight: 600
  input:
    fontSize: "15px"
  empty-body:
    fontSize: "18px"
  empty-title:
    fontSize: "26px"
    fontWeight: 600
  resume-label:
    fontSize: "10px"
    letterSpacing: "0.08em" # max: wider tracking extracts as spaced letters in ATS parsers (engine/test/ats.test.js)
  resume-body:
    fontFamily: "Instrument Sans Variable, IBM Plex Sans, Source Serif 4 Variable, Georgia, Arial"
    fontSize: "12.5px"
    lineHeight: 1.5
  resume-body-student:
    fontSize: "13px"
  resume-role:
    fontSize: "15px"
  resume-name:
    fontSize: "30px"
    fontWeight: 600
  resume-name-student:
    fontSize: "31px"
    fontWeight: 650
rounded:
  dev: "2px"
  pro-sm: "6px"
  pro-md: "10px"
  pro-lg: "14px"
  stu-sm: "10px"
  stu-md: "16px"
  stu-lg: "20px"
  stu-pop: "24px"
  resume-card: "18px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  topbar: "52px"
  tap: "40px"
  tap-touch: "44px"
components:
  button-primary-developer:
    backgroundColor: "{colors.dev-signal}"
    textColor: "{colors.dev-ink}"
    rounded: "{rounded.dev}"
    height: "40px"
    padding: "0 14px"
  button-primary-professional:
    backgroundColor: "{colors.pro-ink}"
    textColor: "{colors.pro-surface}"
    rounded: "{rounded.pro-sm}"
    height: "40px"
    padding: "0 14px"
  button-primary-student:
    backgroundColor: "{colors.stu-green}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    height: "40px"
    padding: "0 14px"
  button-secondary-student:
    backgroundColor: "{colors.stu-tonal}"
    textColor: "{colors.stu-ink}"
    rounded: "{rounded.pill}"
  field-cell-developer:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.dev}"
    padding: "7px 10px 6px"
  field-cell-professional:
    backgroundColor: "{colors.pro-surface}"
    rounded: "{rounded.pro-md}"
    padding: "7px 12px 6px"
  field-cell-student:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.stu-md}"
    padding: "8px 14px 7px"
  chip-student:
    backgroundColor: "{colors.stu-mint-wash}"
    textColor: "{colors.stu-mint-ink}"
    rounded: "{rounded.pill}"
---

# Design System: Shortlist

## Overview

**Creative North Star: "One Form, Three Hands"**

The editor is a printed application form (Impeccable's "Form 01"): ruled cells with the label set inside the top of each one, numbered sections in print order, and the first question on the form is who the resume is for. That structure is fixed. What changes with the answer is the hand the form is filled in. A **Student** gets taste-skill's soft, friendly hand: Funnel type, mint selections, a sage desk under the sheet, everything rounded. A **Professional** gets Emil's austere hand: Geist with Geist Mono metadata, cool greys, 1px hairlines, one black primary button. A **Developer** gets Impeccable's technical hand: Public Sans with tabular figures, hard black rules, a black band across the top and a single international-orange signal.

Every mode set is a token set scoped by `data-mode` on the app root. Colour, fonts, radius, the weight of the rule that marks the current tab, density inside the scrolling form, and shadows change. Grid, sizes, positions and copy do not, so switching mode never moves the layout (verified at 1440, 390 and 320px). A pointer switch crossfades every colour, rule and radius in 220ms with Emil's ease-out; a keyboard switch is instant.

Motion is Emil's everywhere, whatever the mode: a clip-path highlight that travels between modes, popovers that scale out of their trigger, tooltips with a warm-up delay, a swipeable, pausable undo toast, entries that slide when moved, hold-to-clear. Keyboard actions never animate; reduced motion removes movement and keeps fades. The warm-paper editorial look the app started with (cream, serif display, ink blue) is a rejected anti-reference.

**Key Characteristics:**
- One structure, three token sets; the layout is identical in every mode.
- The form metaphor in every hand: ruled cells, labels inside, print-order numbers on tabs.
- One emphasis colour per mode: orange (Developer), black (Professional), green (Student).
- Motion explains state and never decorates; keyboard is always instant.
- The printed resume has templates separate from the mode (each mode defaults to its own) and always wears the user's own colours and font.

## Brand and landing page

**"Ink, paper and three hands."** Outside the editor, Shortlist itself has no mode and no accent: ink (brand-ink, #111216) on white paper, a cool desk (brand-desk) under pictures, grey rules (brand-rule) and secondary text in brand-ink-2. The primary action is an ink button. Colour on the landing page comes only from the three modes, which appear as full-width bands (sage for Student, white for Professional, black for Developer), each set in its own mode's fonts. The sticky nav takes the hand of the band under it (220ms, the editor's ease-out).

Type is Archivo variable (SIL OFL, `app/welcome/fonts/`): display at width 112-125% and weight 600-680 with -0.02em tracking, up to 96px; body at 100% width. Controls have 4px corners; there is one shadow, for sheets and frames. The icon is a short list on an ink tile: three white bars that get shorter and one orange dot for the pick (`docs/brand/`). The editor's top bar draws the bars in each mode's colours and keeps the dot orange.

## Colors

Three restrained palettes, each with exactly one voice for action and selection.

### Primary
- **International Orange** (dev-signal): Developer's only signal. Always a fill with ink text on it (6.7:1): the Print button, the current-tab bar, the mark in a chosen option, Undo, the Preview selection on phones. As text it darkens to **Burnt Orange** (dev-signal-ink, 5:1).
- **Graphite Ink** (pro-ink): Professional's primary is the ink itself. The Print button, the chosen mode, palette and font, the current-tab bar.
- **Garden Green** (stu-green): Student's action colour: Print, the current-tab bar, the focus ring, the mark in a chosen option. White text on it is 6.6:1.

### Secondary
- **Soft Mint** (stu-mint): Student's selection fill (the chosen mode, palette, font), with ink text. Never an action.
- **Tonal Mint** (stu-tonal): Student's secondary buttons (Upload photo, Add), dark enough to stand 1.5:1 off the ground.
- **Mint Wash** (stu-mint-wash): chips and hover washes; text on it is **Mint Ink** (stu-mint-ink).

### Neutral
- **Form White / Cool Paper** (dev-form, stu-form, pro-surface): the form column. Field cells are always pure white.
- **Grey Tray / Sage Desk / Pale Canvas** (dev-tray, stu-sage, pro-canvas): the desk under the A4 sheet. The sage desk is taste-skill's lit ground.
- **Cell Rule** (dev-cell-rule) and **Hairlines** (pro-hairline, pro-hairline-strong): field edges and dividers. Developer rules are visible control edges (2.7:1); Professional rules are whisper-quiet.
- **Saved Green** (pro-saved): Professional's save tick only.
- **Danger Red** (danger): Clear all hover and the hold-to-clear fill, errors, and a page count past the norm for the mode (more than 1 page in Student, more than 2 elsewhere). Student uses a deeper **Rose** (stu-rose) so the count still reads 5.4:1 on the sage desk.
- **Cell Rule** per mode (dev-cell-rule, pro-cell-rule, stu-cell-rule): field edges. Professional and Student stay below 3:1 by design (hairline character); the label inside every cell and the doubled focus edge identify the control. Accepted exception, recorded in the audit.

### Named Rules
**The One Voice Rule.** Each mode has one emphasis colour, and it marks only the primary action, the current selection and Undo. Nothing decorative uses it.

**The White Cell Rule.** Whatever the mode, the cell you type into is white (#ffffff) and the sheet is white. Mode colour lives around the work, never on it.

## Typography

**Developer:** Public Sans, tabular figures everywhere.
**Professional:** Geist Variable for UI; Geist Mono Variable for tab numbers, entry indices, page facts and the badge.
**Student:** Funnel Display for titles, brand and mode names; Funnel Sans for everything else.

**Resume fonts (the printed page, chosen in the theme panel, never by the mode):** Instrument Sans Variable (default), IBM Plex Sans, Source Serif 4 Variable, Georgia, Arial. All bundled or universal, so preview and PDF match.

**Character:** a government form face, an engineer's precise grotesk with a mono, and a friendly rounded display face. All self-hosted (SIL OFL) in `src/fonts/`; only the active mode's faces download.

### Hierarchy
- **Section title** (750 / 600 / 600, 24-30px, 1.1, over a rule): the heading of the open form section, preceded by its print number. It is the largest type in the editor, so each section reads as a page of the form.
- **Mode name** (strong weight: 700 / 600 / 650, 14px): the three answers to "Resume for".
- **Body / input** (400, 15px in fields, 14px in UI, 1.45).
- **Label** (600 / 500 / 500, 12px): the label inside each cell, group titles and the legend.
- **Meta** (11-12.5px): tab numbers, entry indices, page facts. Tabular in every mode, monospaced in Professional.

### Named Rules
**The Same Size Rule.** Sizes and line heights are identical in every mode; only family, weight and tracking change. That is what keeps the layout still when the mode changes.

## Layout

A two-pane workspace under a 52px top bar: the form column (400-500px) beside the preview pane, where the A4 sheet (794px at 96dpi) is scaled to fit. The form column stacks the mode question, the section-tab grid (four across, three at 420px, two at 360px; an eighth cell explains the numbers) and the scrolling section body. Below 960px one pane shows at a time behind a fixed Edit / Preview bar.

Density is the one spatial token a mode may change, and only inside the scrolling form: gaps between blocks (16px, Student 18px) and padding inside cells. Everything that frames the work (bar, columns, mode row, tab grid, preview bar) is fixed. The mode summary always reserves two lines (three at 360px and below) so no mode's sentence pushes the tabs.

## Elevation & Depth

Flat by default, depth by tone: the white form on a grey, pale or sage desk. Shadows appear on the sheet and on floating layers only.

### Shadow Vocabulary
- **Sheet** (Developer `0 1px 2px rgb(0 0 0 / .08), 0 12px 32px -16px rgb(0 0 0 / .3)`; Professional a 1px ring plus a long 60px fall; Student a green-tinted `0 28px 56px -28px rgb(38 45 36 / .32)`): the paper on the desk.
- **Pop** (per mode): the theme popover, the undo toast.
- **Cell** (Student only, `0 1px 2px rgb(10 10 10 / .04)`): a soft lift under field groups.

## Shapes

- **Developer:** square. Cells 0px, controls 2px, square marks and square has-content dots.
- **Professional:** gently curved. Controls 6px, cell groups and entries 10px, the popover 14px, round marks and a round avatar.
- **Student:** round. Cell groups 16px, entries 20px, popover 24px, pill buttons and chips, circular marks.

Cells inside a group always share their 1px rules; a ring drawn on top of each group redraws the rounded outline over the clipped corners.

## Components

### Buttons
- **Shape:** per mode (2px / 6px / pill), 40px tall (44px on touch).
- **Primary:** the mode's one voice: orange with ink text, black with white text, green with white text. Disabled sits back in a muted tone of the bar.
- **Press:** every button scales to 0.97 in 160ms ease-out (icon buttons and swatches 0.94). Hover colour changes are gated to real hover devices.
- **Secondary:** an outlined white button (Developer ink, Professional hairline) or Student's tonal mint.
- **Clear all:** a ghost button with a danger hover. Hold for 2s and a red fill sweeps across (linear) to clear at once; let go and it snaps back in 200ms. A click or Enter asks first. Either way the undo toast then offers "Resume cleared · Undo" for 6 seconds.

### Mode switch (signature)
Three ruled cells, each stating its effect ("Two columns, projects first"). The selection is an inverted copy of all three cells clipped to the chosen one; moving the clip travels 240ms ease-in-out and recolours text in the same motion. Keyboard arrows move it instantly. The summary underneath re-enters with a 3px blur crossfade.

### Section tabs (signature)
A ruled grid where every tab shows its print position (01-07). Selection is instant: a white cell with a bar in the mode's voice along its bottom (3px / 2px / 3px). When the mode reorders the page, renumbered tabs flash in the signal colour (kept under reduced motion: it is colour, not movement). A has-content dot settles in once.

### Inputs / Fields
- **Style:** a white cell with the label inside its top edge; neighbours share their rules.
- **Focus:** the border turns to the mode's focus colour and doubles inward (inset 1px), raised above its neighbours.

### Chips
Skills: outlined squares (Developer), hairline 6px tags (Professional), mint pills (Student).

### Undo toast
A dark pill that enters from below in 400ms `ease`, leaves in 200ms, pauses on hover, focus and a hidden tab, shows a linear countdown hairline, and can be flicked down (40px or 0.11px/ms).

### Theme popover
Hangs from the trigger's right edge and scales out of its top-right corner (180ms in, 120ms out); opened by keyboard it appears at once. Palettes in a ruled 3-column grid, custom colours, five resume fonts.

### Add & arrange
A full-width row under the section grid ("Numbers show print order · + Add & arrange") opens a popover: each section with its print number, a show/hide checkbox, up/down buttons (instant: repeated actions) and a remove button for optional and custom sections, then "Use the <mode> order" and "Add a section". Hidden sections keep their tab, greyed and numbered "––", with a dashed note in the editor offering "Show on resume". The panel moves up and scrolls inside itself rather than run off a short window.

### Resume switcher
In the top bar after the brand: "/ Jane Doe ▾" with a count when there are several. Its popover hangs from the top left (the mirror of the theme popover): the resumes as rows (title, then mode · person, a check on the open one), a name field, New / Duplicate / Delete, then Backup (Save file / Open file) with a plain-language error under it. Under 1100px the product name gives way to the resume name.

### Document tabs
Resume | Cover letter | Applications above the mode switch: plain text tabs with a 2px signal underline on the selected one. Applications takes the full width (a centred 880px column) since it has no page to preview.

### Page options (in the theme popover)
A "Page" group of segmented controls (label left, control right): text size, line spacing, side margins, header, photo, plus a page-language select with a one-line note. Selection is instant. Text size is CSS `zoom` on an inner wrapper so each mode's proportions hold; top and bottom margins never change (page breaks depend on them).

### Cover letter page
Same root classes as the resume, so each mode's header and contacts carry over; the body is a ~560px measure: date, recipient block, paragraphs, sign-off, then the name in the primary colour. A centred header never centres the body.

### Applications
Cards in the entry pattern: a status label (soft tint + the word; Rejected also struck through, colour is never the only signal), the title "Role at Company", link and remove icons, then fields. Status filters are pills with tabular counts.

## Do's and Don'ts

### Do:
- **Do** put every visual difference between modes in the token sets on `.app[data-mode]`; keep markup and sizes shared.
- **Do** keep keyboard-initiated actions instant, and keep fades under reduced motion.
- **Do** use Emil's curves only: `cubic-bezier(0.23, 1, 0.32, 1)` for enter, exit and colour, `cubic-bezier(0.77, 0, 0.175, 1)` for things that travel.
- **Do** keep the printed resume in the user's theme colours and font in every mode.
- **Do** scope top-bar button styles to `.topbar-actions > .btn`: popovers live inside the header and sit on page colours, not the bar's.
- **Do** keep the English page layout fixed when adding a language: widen only for `:not([lang="en"])` after measuring the real headings.

### Don't:
- **Don't** change a size, padding or position that frames the work per mode; the layout must not move on switch.
- **Don't** use a mode's emphasis colour for decoration (The One Voice Rule).
- **Don't** use `transition: all`, `ease-in`, entrances from `scale(0)` or keyframes on frequently triggered UI.
- **Don't** bring back the warm-paper editorial look (cream, serif display, ink blue).
