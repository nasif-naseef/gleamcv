---
name: restyle-resume
description: Suggests whole new looks for a Shortlist resume (template, colours, font, spacing) from a seed, shows each with its reason and risk, and puts the chosen one on the file. Use when the user wants a new look, a different template, other colours, or ideas for how the resume could look.
---

<!-- Generated from plugin/skills by scripts/sync-skills.js. Edit the source, then run npm run sync:skills. -->

# Restyle a resume

A look is a template with its own colours, font and spacing. Ideas come from `deal_styles`, which deals five cards from a seed: the seed's roll, Shortlist's pick for this resume, two challengers and the plain resume most people send.

1. Call `deal_styles` with the resume's mode. Show every card with its label, thesis and risk, and the challengers' verdicts. Keep the seed to yourself, as the editor does: don't show it or ask the user for one.
2. To re-roll, deal again with the next `round`, the codes already shown in `exclude` and a `register` of plain, safer or bolder. Put what the user says they want in `steer` as plain words ("warmer, serif, fits on one page"). From round 2 the result has an `ask`: put that question to the user. After two re-rolls, ask what is missing.
3. Put the one they pick on the file with `apply_style`, with `change` if they want it altered ("darker, in a serif"). It keeps a version of the file it replaces.
4. Run `count_pages`: a new template or size can change the length. If it grew, use the resume-pdf skill's steps to fit it.

Only the look changes; never edit the person's words in this skill. `list_templates` shows the templates by name when the user asks for one in particular.
