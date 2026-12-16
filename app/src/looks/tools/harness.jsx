// A page for the template tools (never shipped): it draws a resume with the
// app's own components (ResumePreview inside Paper, the same CSS and print
// rules) so a script can screenshot it or print it to PDF, many times, in one
// browser. Vite serves it in development only; the build does not include it.
//
//   window.__draw({ resume, paper })   draws; resolves with { pages } once fonts
//                                      and the page count have settled
//   window.__define(record)            adds an unlisted template (a record from
//                                      defineLook) so a part can be tried on its own
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/source-serif-4";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-sans/700.css";
import "@fontsource/ibm-plex-serif/400.css";
import "@fontsource/ibm-plex-serif/600.css";
import "@fontsource-variable/literata";
import "@fontsource-variable/eb-garamond";
import "@fontsource-variable/public-sans";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "@fontsource-variable/libre-franklin";
import "@fontsource-variable/work-sans";
import "@fontsource-variable/archivo";
import "../../ui/tokens.css";
import "../../ui/paper.css";
import "../../ui/print.css";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import Paper from "../../component/preview/Paper";
import ResumePreview from "../../component/preview/ResumePreview";
import CoverLetter from "../../component/preview/CoverLetter";
import { PAPERS, pageStyle } from "../../resume/paper";
import { normalizeResume } from "../../resume/model";
import { restyle } from "../../resume/styles";
import { LAYOUT_IDS, LEGACY_IDS, TEMPLATES } from "../../resume/templates";
import { defineLook } from "../record";
import { LOOKS } from "../index";
import { PEOPLE, PEOPLE_IDS, CASE_IDS, caseResume } from "./people";
import { partSpecs, selectLooks } from "./select";
import { fitToPage } from "../fit";

const root = createRoot(document.getElementById("root"));
const style = document.head.appendChild(document.createElement("style"));
let seq = 0;

const frame = () => new Promise((r) => requestAnimationFrame(() => r()));

window.__define = (spec) => {
  const look = defineLook(spec);
  const [primary, secondary] = look.colours[0];
  TEMPLATES[look.id] = { id: look.id, label: look.name, name: look.name, layout: look.layout, ...(look.side ? { side: look.side } : {}), base: look.id, look, summary: look.summary, style: { primary, secondary, fontFamily: look.pairs[0][1], size: "medium", spacing: look.spacing, margins: look.margins } };
  return look;
};
// What the Node side asks for (it never imports app code itself).
window.__tools = {
  looks: () => LOOKS,
  select: (args) => selectLooks(args),
  parts: (spec) => partSpecs(spec),
  people: () => PEOPLE_IDS,
  cases: () => CASE_IDS,
  person: (id) => PEOPLE[id](),
  caseResume: (id, person) => caseResume(id, person),
  legacyIds: () => LEGACY_IDS,
  layoutIds: () => LAYOUT_IDS,
  legacyLayouts: () => Object.fromEntries(LEGACY_IDS.map((id) => [id, TEMPLATES[id].base ?? id])),
};

// normalizeResume only knows the listed templates; an unlisted one (from __define) is put back after.
const prepare = (resume, paper) => {
  const clean = normalizeResume({ ...resume, theme: { ...resume.theme, paper } });
  return restyle({ ...clean, theme: { ...clean.theme, template: resume.theme.template ?? clean.theme.template } });
};
// fitToPage on a resume, as the editor would call it.
window.__tools.fit = (resume, paper = "a4") => fitToPage(prepare(resume, paper));
// The resume as the editor holds it: normalised, with its template's look put on.
window.__tools.prepare = prepare;

window.__draw = async ({ resume, paper = "a4", letter = false }) => {
  const r = prepare(resume, paper);
  style.textContent = pageStyle(paper);
  const reports = [];
  const View = letter ? CoverLetter : ResumePreview;
  flushSync(() =>
    root.render(
      // The editor's own frame (shell, stage), so the print rules in ui/print.css apply as they do there.
      <div className="shell">
        <div className="stage">
          <div className="stage-page">
            <Paper key={++seq} paper={PAPERS[paper]} onPages={(n) => reports.push(n)}>
              <View resume={r} />
            </Paper>
          </div>
        </div>
      </div>
    )
  );
  await document.fonts.ready;
  // Wait until the page count has stayed the same for a few frames and no
  // measuring is pending.
  let last = null;
  let stable = 0;
  for (let i = 0; i < 80 && stable < 4; i++) {
    await frame();
    const el = document.querySelector(".paper-frame");
    const now = `${el?.dataset.pages}|${el?.dataset.measuring ?? ""}`;
    stable = now === last && !el?.dataset.measuring ? stable + 1 : 0;
    last = now;
  }
  await document.fonts.ready;
  return { pages: Number(document.querySelector(".paper-frame")?.dataset.pages ?? 1) };
};
// The visible text of the drawn resume, one entry per heading, paragraph and
// list item, in markup order: what the PDF's text should contain, in that order.
window.__leaves = () =>
  [...document.querySelectorAll(".sheet .resume h1, .sheet .resume h2, .sheet .resume h3, .sheet .resume p, .sheet .resume li")]
    .map((el) => {
      // Text nodes joined by a space, so two spans side by side ("German" "Native") read as two words.
      const parts = [];
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest(".r-bm, style") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
      while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
      // The size as drawn: the computed size is before the text-size zoom, which the root's .r-zoom applies.
      const zoom = parseFloat(getComputedStyle(el.closest(".r-zoom") ?? el).zoom) || 1;
      return { text: parts.join(" ").replace(/\s+/g, " ").trim(), heading: el.matches("h2.r-heading"), col: el.closest(".r-side") ? "side" : "main", px: parseFloat(getComputedStyle(el).fontSize) * zoom, small: !!el.closest(".r-contacts") };
    })
    .filter((l) => l.text);
window.__ready = true;
