# What GleamCV can take from GrapesJS

2026-12-23. The owner asked to study [GrapesJS](https://github.com/GrapesJS/grapesjs) (BSD-3, a framework for visual web builders: newsletters, landing pages) and work out how it could improve GleamCV's engine. Sources: its README, [Component Manager](https://grapesjs.com/docs/modules/Components.html), [Trait Manager](https://grapesjs.com/docs/modules/Traits.html), [Storage Manager](https://grapesjs.com/docs/modules/Storage.html), [Undo Manager API](https://grapesjs.com/docs/api/undo_manager.html) and the [Document Projects release](https://grapesjs.com/blog/release-document-builder).

## How GrapesJS is built

- **Components** are typed models with a view. Types sit in a stack; HTML is parsed by asking each type, newest first, `isComponent(el)`. The model is the source of truth for export (`toHTML`, `toJSON`); the view is only how the canvas shows it.
- **Traits** declare a component's editable settings as data (`traits: ['name', { type: 'checkbox', name: 'required' }]`); the editor draws the controls from them.
- **Style Manager, Blocks, Layers, Asset Manager, Code Viewer**: panels over the same model.
- **Storage Manager**: one interface over local and remote storage, with autosave.
- **Undo Manager**: one stack of model changes, whoever made them.
- **Plugins** add types, blocks and commands. Printable A4/Letter "Document Projects" exist only in the paid Studio SDK (June 2025), not in the open-source framework.

## Decision: take the patterns, not the library

GrapesJS is a free-form page builder. GleamCV's promises run the other way: the page is a function of structured resume data and a template record, text order is fixed for parsers, every template passes the print, contrast and one-page checks, and "the preview is the PDF". Embedding GrapesJS in the editor would let a person (or an agent) place text anywhere, which breaks the ATS order and the print checks, and it would add a large editor to a page whose bytes are capped by `check:size`. So GrapesJS is not added as a dependency.

Four of its ideas fit GleamCV's engine, roughly in order of value:

1. **Traits for template knobs.** A template's tweakable settings (`STYLE_KEYS`, `PAGE_OPTIONS`, a look's colour pairs and font pairs) are known as data, but each surface lists them its own way: the Look screen, `deal_styles` and `applyStyle` in the engine, `fit`, the format guide. One trait list per setting (name, type, allowed values, label, which templates honour it) would let the editor draw the controls, the MCP tools validate a style change and describe it to an agent, and `fit` read its ladder from the same place. It also gives agents one tool, "set these settings", in place of dealing cards to reach a single colour.
2. **One change log for undo and review.** Today the editor's undo toast, the agent change review (`review.js`: `diffResumes`, `revertChange`) and workspace versions (`list_versions`, `restore_version`) are three mechanisms. GrapesJS keeps one stack of changes whoever made them. A shared log of path-level changes (who, when, before, after) would let a person undo an agent's edit from the toast, review their own edits the same way, and let versions be points in that log.
3. **A storage interface.** `library.js` (localStorage), live sessions (`live.js`, the hosted Durable Object) and the engine's resume files are separate code paths that each handle saving, conflicts and versions. A small adapter interface (load, save with a version, list, watch) with those three behind it would make the version checks and "changed since you read it" handling one piece of code, and open the door to a file on disk as a live source for the desktop bundle.
4. **A recogniser stack for import.** The import reader already sorts lines into parts with heading and layout rules. Shaping those rules as a stack of recognisers, each with an `isPart(lines)` test and newest first, would let a new source (another export format, another language's headings) be added as one module with its own fixtures in the proof set, without touching the others.

## Not taken

- A drag-and-drop template designer built on GrapesJS. It could be done safely only by letting it pick parts and write a finish that goes through the same record lint and print check, which is what `npm run looks:sheet --part` and the record already do in code. Worth revisiting if people outside the project want to make templates.
- Document Projects: paid, and GleamCV already has true A4/Letter pages with page counts that match the PDF.

## Next step

Start with (1): a `traits` list in `app/src/resume/` read by the Look screen, `styles.js`, `fit.js` and the MCP tool descriptions, with a test that every surface lists the same settings.
