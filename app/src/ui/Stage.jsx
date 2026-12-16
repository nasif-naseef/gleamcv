import { useEffect, useLayoutEffect, useRef } from "react";
import { useApp } from "./context";
import { findSections, findSectionsByIds, groupAt } from "./findSection";
import { isWriteView } from "./registry";
import { spring } from "./spring";
import { SHEET_QUERY } from "./layout";
import Paper from "../component/preview/Paper";
import ResumePreview from "../component/preview/ResumePreview";
import CoverLetter from "../component/preview/CoverLetter";
import "./paper.css";

const TYPING_MS = 1400;
// How far from the top of the stage the section being edited rests.
const offset = () => (window.matchMedia?.(SHEET_QUERY).matches ? 96 : 170);

// The page, on the right. It is the real printed page (the preview is the
// PDF). While someone writes, the page scrolls to the part they are editing
// and, only while they type, softly fades the rest.
export default function Stage() {
  const app = useApp();
  const { resume, previewRef } = app;
  const stage = useRef(null);
  const scroller = useRef(null);
  const typing = useRef(0);
  const writing = isWriteView(app.view);
  const group = writing ? app.section : null;

  // Marks the parts of the page that belong to the section being edited.
  useLayoutEffect(() => {
    const root = previewRef.current;
    if (!root) return;
    root.querySelectorAll("[data-on]").forEach((el) => el.removeAttribute("data-on"));
    if (group) findSections(root, resume, group).forEach((el) => el.setAttribute("data-on", ""));
  });

  // While an AI's changes are being reviewed, the parts of the page it changed are marked.
  const reviewing = app.view === "review";
  const changes = app.review.panel.changes;
  useLayoutEffect(() => {
    const root = previewRef.current;
    if (!root) return undefined;
    const marked = [];
    if (reviewing) {
      for (const c of changes) {
        const [first, second] = c.path;
        const els = first === "info" ? findSections(root, resume, "about") : findSectionsByIds(root, resume, [first === "custom" ? (c.id ?? second) : first]);
        els.forEach((el) => {
          el.setAttribute("data-changed", "");
          marked.push(el);
        });
      }
    }
    return () => marked.forEach((el) => el.removeAttribute("data-changed"));
  });

  if (!scroller.current) scroller.current = spring((y) => stage.current && (stage.current.scrollTop = y), { response: 0.6 });

  // Scrolls the page to that part when the section changes (not on every keystroke).
  useEffect(() => {
    const el = stage.current;
    const root = previewRef.current;
    if (!el || !root || !group) return;
    const [first] = findSections(root, resume, group);
    // Nothing of this section on the page yet: leave the page where it is.
    if (!first && group !== "about") return;
    const top = group === "about" ? 0 : first.getBoundingClientRect().top + el.scrollTop - offset();
    scroller.current.set(el.scrollTop);
    scroller.current.to(Math.max(0, Math.min(top, el.scrollHeight - el.clientHeight)));
    // Only when the section changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group]);

  // Screens that are not writing (Look, Check, Review...) show the page from its top, with the name large,
  // not where the last section left it.
  useEffect(() => {
    const el = stage.current;
    if (!el || writing || el.scrollTop === 0) return;
    scroller.current.set(el.scrollTop);
    scroller.current.to(0);
  }, [writing, app.view]);

  // The person's own scrolling wins over the spring.
  const interrupt = () => scroller.current.stop();
  useEffect(() => () => scroller.current.stop(), []);

  // Typing: the rest of the page fades for a moment after the last key.
  useEffect(() => {
    const el = stage.current;
    const on = (e) => {
      if (!e.target.closest?.("input, textarea, [contenteditable]")) return;
      el.dataset.typing = "";
      clearTimeout(typing.current);
      typing.current = setTimeout(() => delete el.dataset.typing, TYPING_MS);
    };
    document.addEventListener("input", on, { passive: true });
    return () => {
      document.removeEventListener("input", on);
      clearTimeout(typing.current);
    };
  }, []);

  // A click on the page opens that section for editing.
  const onClick = (e) => {
    if (!writing || e.target.closest("a")) return;
    const to = groupAt(previewRef.current, resume, e.target);
    if (to) app.go(`write/${to}`, {}, { focus: "keep" });
  };

  const letter = app.isLetter;
  return (
    <div className="stage" ref={stage} onWheel={interrupt} onTouchStart={interrupt} onKeyDown={interrupt} onClick={onClick} tabIndex={0} role="region" aria-label={letter ? "Your letter" : "Your page"} data-writing={writing || undefined} data-reviewing={reviewing || undefined}>
      <div className="stage-page">
        {/* The browser's own Print takes its paper from here; paper.css has A4. */}
        <style>{`@media print { @page { size: ${app.paper.css}; } }`}</style>
        {/* Keyed by document, so Paper measures the one now showing. */}
        <Paper onPages={app.setPages} key={letter ? "letter" : "resume"} paper={app.paper}>
          {letter ? <CoverLetter resume={resume} ref={previewRef} /> : <ResumePreview resume={resume} ref={previewRef} />}
          {app.empty && (
            <div className="sheet-empty">
              <strong>{letter ? "Your letter starts here" : "Your page starts here"}</strong>
              <span>{letter ? "Your name and contacts come from the resume." : "It fills in as you write."}</span>
            </div>
          )}
        </Paper>
      </div>
      {/* The engine and screen readers read the length from here. */}
      <p className="page-count visually-hidden" aria-live="polite">
        {app.pages === 1 ? "1 page" : `${app.pages} pages`}
      </p>
    </div>
  );
}
