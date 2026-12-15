# Template credits

Five printed templates follow the layout of openly licensed resume designs.
Each one is redrawn in Shortlist's own CSS (`app/src/component/resumestyling.css`)
on Shortlist's own markup. No code, fonts, images or text were copied from the
sources; what we took is the general arrangement of the page, credited here.

| Template | After | Licence of the source |
| --- | --- | --- |
| Banner (`banner`) | Reactive Resume's Ditto, Pikachu and Leafish templates; the JSON Resume theme Kendall | MIT (Reactive Resume, by Amruth Pillai); MIT (jsonresume-theme-kendall) |
| Ledger (`ledger`) | Reactive Resume's Porygon template | MIT |
| Boxed (`boxed`) | Reactive Resume's Lapras template | MIT |
| Accent (`accent`) | Awesome-CV by Byungjin Park | LPPL 1.3c. Only the idea of the page is borrowed (light given names with a bold surname, a coloured headline, headings that run into a rule); nothing of the LaTeX class is used |
| Sidebar (`sidebar`) | Reactive Resume's Gengar and Glalie templates; the JSON Resume theme Elegant | MIT; MIT (jsonresume-theme-elegant) |

Sources, checked on 2026-12-15:

- Reactive Resume: https://github.com/AmruthPillai/Reactive-Resume (licence: https://docs.rxresu.me/meta/license; templates: https://docs.rxresu.me/guides/choosing-a-template)
- jsonresume-theme-kendall: https://www.npmjs.com/package/jsonresume-theme-kendall
- jsonresume-theme-elegant: https://www.npmjs.com/package/jsonresume-theme-elegant
- Awesome-CV: https://github.com/posquit0/Awesome-CV

Commercial builders such as FlowCV were looked at for general patterns only;
none of their templates is copied.

Every template here keeps Shortlist's ATS rules (`engine/test/ats.test.js`):
reading order of title, company, dates and bullets in the DOM, letter-spacing
at most 0.08em, no positioned list items, and no synthesized italics.
