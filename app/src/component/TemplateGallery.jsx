import { memo, useEffect, useId, useMemo, useRef, useState } from "react";
import ResumePreview from "./preview/ResumePreview";
import StyleIdeas from "./StyleIdeas";
import { Icon } from "./icons";
import { MODES } from "../resume/modes";
import { LAYOUT_IDS, MODE_TEMPLATES, TEMPLATES, TEMPLATE_IDS } from "../resume/templates";
import { STYLE_KEYS, restyle, templateStyle } from "../resume/styles";
import { SERIF_FONTS, isResumeEmpty, normalizeResume } from "../resume/model";
import student from "../../../engine/examples/student.json";
import professional from "../../../engine/examples/professional.json";
import developer from "../../../engine/examples/developer.json";
import { paperFor } from "../resume/paper";

const EXAMPLES = { student, professional, developer };

const LAYOUTS = [
  ["all", "All"],
  ["single", "One column"],
  ["two-column", "Side column"],
];
const TYPES = [
  ["any", "Any font"],
  ["serif", "Serif"],
  ["sans", "Sans serif"],
];

// What a search looks through: the look's name, what it is like and its layout's name.
const searchText = (id) => {
  const t = TEMPLATES[id];
  return `${t.label} ${t.summary} ${TEMPLATES[t.base].label}`.toLowerCase();
};
const isSerif = (id) => SERIF_FONTS.includes(templateStyle(id).fontFamily);

// Renders its children only once it is near the screen, so a gallery of many
// live pages draws the ones in view first. Without IntersectionObserver (tests,
// old browsers) it renders at once.
function useNearScreen(ref) {
  const [near, setNear] = useState(() => typeof IntersectionObserver === "undefined");
  useEffect(() => {
    if (near || !ref.current) return;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "600px 0px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [near, ref]);
  return near;
}

// What the thumbnails show: the person's own resume in every template, so they
// pick by how their words look. An empty resume borrows the mode's example
// (the same ones the engine ships), dressed in the person's colours and font.
export function galleryResume(resume) {
  if (!isResumeEmpty(resume)) return resume;
  const example = normalizeResume(EXAMPLES[resume.mode]?.resume ?? EXAMPLES.professional.resume);
  return { ...example, mode: resume.mode, theme: { ...example.theme, ...resume.theme } };
}

// Clicks on the backdrop land on the dialog itself; .tpl-inner fills the box.

// One live miniature of the first printed page, shrunk in CSS (--thumb in
// app.css) from the real layout on the resume's paper (A4 or Letter), so it is the page that prints. It is a picture to the
// screen reader (the card's name and summary say what it is) and inert, so
// nothing inside it takes focus.
const Thumb = memo(function Thumb({ resume, template }) {
  const ref = useRef(null);
  const near = useNearScreen(ref);
  // Each in its own look, with any changes the person made to it.
  const shown = useMemo(() => near && restyle({ ...resume, theme: { ...resume.theme, template } }), [near, resume, template]);
  const paper = paperFor(resume);
  return (
    <span className="tpl-thumb" aria-hidden="true" inert ref={ref} style={{ "--page-w": paper.width, "--page-h": paper.height }}>
      <span className="tpl-thumb-sheet">{shown && <ResumePreview resume={shown} />}</span>
    </span>
  );
});

function Card({ id, name, checked, onPick, resume }) {
  const t = TEMPLATES[id];
  return (
    <label className="tpl-card">
      <input type="radio" name={name} value={id} checked={checked} onChange={() => onPick(id)} />
      <Thumb resume={resume} template={id} />
      <span className="tpl-card-text">
        <span className="tpl-card-name">
          {t.label}
          {checked && <Icon name="check" className="tpl-card-check" />}
        </span>
        <small>{t.summary}</small>
      </span>
    </label>
  );
}

// A full-window chooser for the printed template. Picking a card applies it at
// once (the preview behind updates), so the person can try a few and close
// when they like one. The radios keep it one choice, with arrow keys between cards.
// The parent owns `open`, so the thumbnails render only while it shows.
function TemplateGallery({ open, onClose, resume, onPick, onApplyStyle }) {
  const id = useId();
  const dialogRef = useRef(null);
  const [layout, setLayout] = useState("all");
  const [type, setType] = useState("any");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      // Each visit starts with every look in view.
      setLayout("all");
      setType("any");
      setQuery("");
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);
  const mode = resume.mode;
  const modeLabel = MODES[mode]?.label ?? "this mode";
  const chosen = resume.theme.template;
  const recommended = MODE_TEMPLATES[mode] ?? MODE_TEMPLATES.professional;
  // Following the mode, the mode's first template is the one printing.
  const current = chosen === "auto" || !TEMPLATES[chosen] ? recommended[0] : chosen;
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const fits = (t) =>
    (layout === "all" || TEMPLATES[t].layout === layout) &&
    (type === "any" || isSerif(t) === (type === "serif")) &&
    words.every((w) => searchText(t).includes(w));
  // The rest by layout: each layout, then the worlds drawn on it.
  const families = LAYOUT_IDS.map((base) => [base, TEMPLATE_IDS.filter((t) => TEMPLATES[t].base === base && !recommended.includes(t) && fits(t))]);
  const found = recommended.filter(fits).length + families.reduce((n, [, ids]) => n + ids.length, 0);
  // The thumbnails ignore the chosen template, so a pick doesn't re-render all
  // of them: only a change to the content, or to some template's look, does.
  // (A pick moves the look between fields without changing any template's.)
  const { template: _picked, ...look } = resume.theme;
  const lookKey = JSON.stringify([
    Object.fromEntries(Object.entries(look).filter(([k]) => !STYLE_KEYS.includes(k) && k !== "styledFor" && k !== "styles")),
    TEMPLATE_IDS.map((t) => STYLE_KEYS.map((k) => restyle({ ...resume, theme: { ...resume.theme, template: t } }).theme[k])),
  ]);
  const base = useMemo(
    () => (open ? galleryResume({ ...resume, theme: { ...look, template: "auto" } }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, resume.info, resume.mode, resume.sections, resume.custom, resume.experience, resume.education, resume.projects, resume.certificates, resume.volunteering, resume.languages, resume.references, resume.skills, resume.achievements, resume.interests, lookKey]
  );
  const shown = base;
  const name = `${id}-template`;
  const example = open && isResumeEmpty(resume);

  const group = (key, title, ids) =>
    ids.length > 0 && (
      <section key={key} className="tpl-group" aria-labelledby={`${id}-${key}`}>
        <h3 className="tpl-group-title" id={`${id}-${key}`}>
          {title}
        </h3>
        <div className="tpl-grid">
          {ids.map((t) => (
            <Card key={t} id={t} name={name} checked={current === t} onPick={onPick} resume={shown} />
          ))}
        </div>
      </section>
    );

  return (
    <dialog
      ref={dialogRef}
      className="tpl-dialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-note`}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <div className="tpl-inner">
      <div className="tpl-head">
        <div>
          <h2 className="tpl-title" id={`${id}-title`}>
            Choose a template
          </h2>
          <p className="tpl-note" id={`${id}-note`}>
            {example
              ? "Shown with an example resume in your colours until you fill in yours."
              : "Each preview is your own resume. A template changes only the look, never what you wrote."}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onClose}>
          Done
        </button>
      </div>
      <div className="tpl-tools">
        <div className="tpl-filters">
          <label className="tpl-search">
            <Icon name="search" />
            <input
              className="input"
              type="search"
              value={query}
              placeholder="Search looks, like serif or ferry"
              aria-label="Search looks"
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="seg" role="radiogroup" aria-label="Layout">
            {LAYOUTS.map(([v, text]) => (
              <label key={v} className="seg-option">
                <input type="radio" name={`${id}-layout`} value={v} checked={layout === v} onChange={() => setLayout(v)} />
                <span>{text}</span>
              </label>
            ))}
          </div>
          <div className="seg" role="radiogroup" aria-label="Font">
            {TYPES.map(([v, text]) => (
              <label key={v} className="seg-option">
                <input type="radio" name={`${id}-type`} value={v} checked={type === v} onChange={() => setType(v)} />
                <span>{text}</span>
              </label>
            ))}
          </div>
        </div>
        <label className="tpl-follow">
          <input type="checkbox" checked={chosen === "auto"} onChange={(e) => onPick(e.target.checked ? "auto" : recommended[0])} />
          <span>
            Follow the mode
            <small>
              {TEMPLATES[recommended[0]].label} for {modeLabel}, and it changes when you switch mode.
            </small>
          </span>
        </label>
      </div>
      {open && (
        <div className="tpl-body">
          {onApplyStyle && <StyleIdeas resume={shown} onApply={onApplyStyle} />}
          <p className="tpl-found" role="status">
            {found === 0 ? (
              <>
                No looks match these filters.{" "}
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setQuery("");
                    setLayout("all");
                    setType("any");
                  }}
                >
                  Show all looks
                </button>
              </>
            ) : (
              `${found} ${found === 1 ? "look" : "looks"}`
            )}
          </p>
          <div role="radiogroup" aria-label="Template">
            {group("rec", `Recommended for ${modeLabel}`, recommended.filter(fits))}
            {families.map(([base, ids]) => group(base, TEMPLATES[base].label, ids))}
          </div>
        </div>
      )}
      </div>
    </dialog>
  );
}

export default TemplateGallery;
