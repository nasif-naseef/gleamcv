import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import Header from "./Header";
import SectionNav from "./SectionNav";
import ModeSwitch from "./ModeSwitch";
import TemplateGallery from "./TemplateGallery";
import InfoEditor from "./editor/InfoEditor";
import EntryListEditor from "./editor/EntryListEditor";
import TagListEditor from "./editor/TagListEditor";
import { CUSTOM_EDITOR, ENTRY_EDITORS } from "./editor/sections";
import Field from "./editor/Field";
import ResumePreview from "./preview/ResumePreview";
import CoverLetter from "./preview/CoverLetter";
import LetterEditor from "./editor/LetterEditor";
import JobTracker from "./JobTracker";
import Paper from "./preview/Paper";
import { useResume } from "../resume/useResume";
import { useJobs } from "../resume/jobs";
import {
  backupFile, jsonResumeFile, plainTextFile, wordSource, createResume, loadReview, saveReview, deleteResumeWithUndo, describe, importResume, keyFor, loadIndex, parseBackup, renameResume, saveIndex,
  undeleteResume,
} from "../resume/library";
import {
  ENTRY_SECTIONS, OPTIONAL_SECTIONS, TAG_SECTIONS, isCustom, isLetterEmpty, isResumeEmpty, sectionOrder, visibleSections,
} from "../resume/model";
import { Icon } from "./icons";
import { getMode } from "../resume/modes";
import { paperFor, pageStyle } from "../resume/paper";
import { getTemplate, inSideColumn } from "../resume/templates";
import UndoToast from "./UndoToast";
import MovedNotice from "./MovedNotice";
import LiveDialog from "./LiveDialog";
import { useLiveAvailable, useLiveSession } from "../resume/live";
import ReviewChanges from "./review/ReviewChanges";
import { ReviewContext } from "./review/ReviewContext";
import { changedPlaces, diffResumes, revertAll, revertChange } from "../resume/review";
import Tooltips from "./Tooltips";
import ViewSwitch from "./ViewSwitch";
import SectionArranger from "./SectionArranger";
import { EASE_OUT, canAnimate, reducedMotion } from "../motion/motion";

const TAG_EDITORS = {
  skills: {
    title: "Skills",
    hint: "Tools, languages and strengths. Press Enter after each one.",
    label: "Add a skill",
    placeholder: "e.g. TypeScript",
    empty: "No skills yet. Add a few you'd want to be hired for.",
    variant: "chips",
  },
  achievements: {
    title: "Achievements",
    hint: "Awards, wins and things you're proud of.",
    label: "Add an achievement",
    placeholder: "e.g. Won the 2023 regional hackathon",
    empty: "Nothing here yet.",
    variant: "list",
  },
  interests: {
    title: "Interests",
    hint: "What you do outside work. A few specific ones beat a long list.",
    label: "Add an interest",
    placeholder: "e.g. Trail running",
    empty: "No interests yet.",
    variant: "chips",
  },
};


// Top-bar colour per mode, for <meta name="theme-color">. Mirrors --bar-bg in app.css.
const THEME_COLOR = { student: "#f8f8f8", professional: "#ffffff", developer: "#0b0b0b" };

const hasText = (obj) => Object.values(obj).some((v) => v.trim() !== "");

function filledSections(resume) {
  const filled = { info: hasText(resume.info) };
  for (const s of ENTRY_SECTIONS) filled[s] = resume[s].some(hasText);
  for (const s of TAG_SECTIONS) filled[s] = resume[s].length > 0;
  for (const c of resume.custom) filled[c.id] = c.entries.some(hasText);
  return filled;
}

// Tab names for custom sections: their own title, or a placeholder.
const customLabels = (resume) =>
  Object.fromEntries(resume.custom.map((c) => [c.id, c.title.trim() || "Untitled section"]));

function entryProps(store, section) {
  return {
    onChange: (index, field, value) => store.updateEntry(section, index, field, value),
    onAdd: () => store.addEntry(section),
    onRemove: (index) => store.removeEntry(section, index),
    onMove: (index, step) => store.moveEntry(section, index, step),
  };
}

function Editor({ section, store, mode }) {
  const { resume } = store;
  const hint = mode.hints[section];
  // Position on the printed page: Profile is the header, then the visible sections.
  const position = ["info", ...visibleSections(resume, mode)].indexOf(section);
  const number = position === -1 ? "––" : String(position + 1).padStart(2, "0");
  if (section === "info") return <InfoEditor info={resume.info} onChange={store.setInfo} number={number} />;
  if (isCustom(section)) {
    const custom = resume.custom.find((c) => c.id === section);
    return (
      <>
        <EntryListEditor
          key={section}
          config={{ ...CUSTOM_EDITOR, title: custom.title.trim() || CUSTOM_EDITOR.title }}
          entries={custom.entries}
          number={number}
          place={`custom.${section}.entries`}
          {...entryProps(store, section)}
        >
          <div className="cells custom-title">
            <Field
              label="Section title"
              placeholder="e.g. Publications"
              value={custom.title}
              onChange={(v) => store.renameSection(section, v)}
            />
          </div>
        </EntryListEditor>
        <button type="button" className="btn btn-danger-ghost remove-section" onClick={() => store.removeSection(section)}>
          <Icon name="trash" />
          Delete this section
        </button>
      </>
    );
  }
  if (ENTRY_EDITORS[section]) {
    return (
      <EntryListEditor
        key={section}
        config={hint ? { ...ENTRY_EDITORS[section], hint } : ENTRY_EDITORS[section]}
        entries={resume[section]}
        number={number}
        place={section}
        {...entryProps(store, section)}
      />
    );
  }
  return (
    <TagListEditor
      {...TAG_EDITORS[section]}
      {...(hint ? { hint } : {})}
      items={resume[section]}
      number={number}
      onAdd={(text) => store.addTag(section, text)}
      onRemove={(index) => store.removeTag(section, index)}
    />
  );
}

// Which document is being edited: the resume, or its cover letter.
const DOCS = [
  { id: "resume", label: "Resume" },
  { id: "letter", label: "Cover letter" },
  { id: "jobs", label: "Applications" },
];

function DocSwitch({ doc, onChange }) {
  return (
    <div className="doc-switch" role="group" aria-label="Document">
      {DOCS.map(({ id, label }) => (
        <button key={id} type="button" aria-pressed={doc === id} onClick={() => onChange(id)}>
          {label}
        </button>
      ))}
    </div>
  );
}

// One resume's editor and preview. Remounted (by key) when the user switches
// resume, so every piece of state starts fresh from that resume's storage.
function Workspace({ storageKey, resumeId, library }) {
  const store = useResume(storageKey);
  const jobs = useJobs();
  const { resume } = store;
  // While the last write failed, what is on screen is in no storage. The switcher
  // makes files and copies from it, and asks for a backup file before it is left.
  const [backedUp, setBackedUp] = useState(null); // the resume a backup file was last saved of
  const unsaved = useMemo(
    () => (store.saved ? null : { resume, backedUp: backedUp === resume, markBackedUp: () => setBackedUp(resume) }),
    [store.saved, resume, backedUp]
  );
  const [chosen, setSection] = useState("info");
  const review = useReview(resumeId, store, setSection);
  // "Connect your AI": an agent's edits arrive as changes to keep or undo.
  const liveInfo = useLiveAvailable();
  const live = useLiveSession({ key: storageKey, resume, onAgentEdit: review.applyAgentEdit });
  const [connecting, setConnecting] = useState(false);
  const [view, setView] = useState("edit"); // small screens show one pane at a time
  const [doc, setDoc] = useState("resume");
  const isLetter = doc === "letter";
  const previewRef = useRef(null);
  const name = resume.info.name.trim();
  const documentTitle = isLetter ? `${name || "Cover"} – cover letter` : name || "Resume";
  // The resume's paper (A4 or Letter): the preview's sheet, its page breaks and the print.
  const paper = paperFor(resume);
  const print = useReactToPrint({ contentRef: previewRef, documentTitle, pageStyle: pageStyle(paper.id) });

  // One undo toast for three kinds of removal: an entry or section, an
  // application, a whole resume. A new removal replaces the older undo.
  const { removed: entryRemoved, dismissUndo: dismissEntry } = store;
  const { removed: jobRemoved, dismissUndo: dismissJob } = jobs;
  const { dismissDeleted } = library;
  const { undone: reviewUndone, dismissUndone } = review;
  useEffect(() => {
    if (!entryRemoved) return;
    dismissJob();
    dismissDeleted();
    dismissUndone();
  }, [entryRemoved, dismissJob, dismissDeleted, dismissUndone]);
  useEffect(() => {
    if (!reviewUndone) return;
    dismissEntry();
    dismissJob();
    dismissDeleted();
  }, [reviewUndone, dismissEntry, dismissJob, dismissDeleted]);
  useEffect(() => {
    if (!jobRemoved) return;
    dismissEntry();
    dismissDeleted();
  }, [jobRemoved, dismissEntry, dismissDeleted]);
  const undo = reviewUndone
    ? { removed: reviewUndone, onUndo: review.redo, onDismiss: dismissUndone }
    : entryRemoved
    ? { removed: entryRemoved, onUndo: store.undoRemove, onDismiss: dismissEntry }
    : jobRemoved
      ? { removed: jobRemoved, onUndo: jobs.undoRemove, onDismiss: dismissJob }
      : { removed: library.deleted, onUndo: library.undoDelete, onDismiss: dismissDeleted };
  const isJobs = doc === "jobs"; // not a document: nothing to print
  const empty = isJobs || (isLetter ? isLetterEmpty(resume) : isResumeEmpty(resume));
  const mode = getMode(resume.mode);
  const template = getTemplate(resume);
  const order = sectionOrder(resume, mode);
  // A section that was just removed falls back to Profile.
  const section = chosen === "info" || order.includes(chosen) ? chosen : "info";
  const labels = useMemo(() => customLabels(resume), [resume]);
  const filled = useMemo(() => filledSections(resume), [resume]);
  const [pages, setPages] = useState(1);
  const [gallery, setGallery] = useState(false);
  const openGallery = useCallback(() => setGallery(true), []);
  // A first resume should fit one page; one or two pages is normal otherwise
  // (PRODUCT.md). Only length past that norm is flagged.
  const maxPages = mode.id === "student" ? 1 : 2;

  // Ctrl/Cmd+P would print the whole editor; print just the resume instead.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") {
        e.preventDefault();
        if (!empty) print();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [empty, print]);

  const themeActions = useMemo(
    () => ({
      onChoosePalette: store.choosePalette,
      onSavePalette: store.savePalette,
      onRemovePalette: store.removePalette,
      onThemeChange: store.setTheme,
      onBrowseTemplates: openGallery,
      onResetLook: store.resetLook,
    }),
    [store.choosePalette, store.savePalette, store.removePalette, store.setTheme, openGallery, store.resetLook]
  );

  const confirmClear = () => {
    if (window.confirm("Clear everything on your resume? You can undo it for a few seconds afterwards.")) store.reset();
  };

  // Each audience mode has its own look (tokens scoped by data-mode in app.css).
  // A pointer switch crossfades the colours for 220ms; the layout never moves.
  // Arrow keys switch instantly: keyboard actions are never animated.
  const appRef = useRef(null);
  const fadeTimer = useRef(0);
  const modeByKeyboard = useRef(false);
  const changeMode = useCallback(
    (id, keyboard) => {
      modeByKeyboard.current = keyboard;
      const app = appRef.current;
      clearTimeout(fadeTimer.current);
      if (app) {
        if (keyboard) delete app.dataset.fading;
        else {
          app.dataset.fading = "";
          fadeTimer.current = setTimeout(() => delete app.dataset.fading, 320);
        }
      }
      store.setMode(id);
    },
    [store]
  );
  useEffect(() => () => clearTimeout(fadeTimer.current), []);

  // Switching audience also re-lays-out the whole sheet. A hard cut reads as a
  // glitch and a plain crossfade shows two documents overlapping; a short blur
  // bridges them into one change. Pointer only; opacity only when reduced.
  const firstMode = useRef(true);
  useLayoutEffect(() => {
    if (firstMode.current) {
      firstMode.current = false;
      return;
    }
    const el = previewRef.current;
    if (modeByKeyboard.current || !canAnimate(el)) return;
    el.animate(
      reducedMotion()
        ? [{ opacity: 0.4 }, { opacity: 1 }]
        : [{ opacity: 0.4, filter: "blur(3px)" }, { opacity: 1, filter: "blur(0px)" }],
      { duration: 280, easing: EASE_OUT }
    );
  }, [mode.id]);

  // The browser chrome follows the top bar of the current mode.
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", THEME_COLOR[mode.id] ?? THEME_COLOR.developer);
  }, [mode.id]);

  return (
    <div className="app" data-mode={mode.id} ref={appRef}>
      <a className="skip-link" href="#editor-panel">
        Skip to editor
      </a>
      <Header
        library={library}
        personName={resume.info.name}
        theme={resume.theme}
        mode={resume.mode}
        saved={store.saved}
        unsaved={unsaved}
        themeActions={themeActions}
        onClear={store.reset}
        onConfirmClear={confirmClear}
        onPrint={print}
        canPrint={!empty}
        onConnect={liveInfo || live.mcp ? () => setConnecting(true) : null}
        liveOn={live.status === "live"}
      />
      {connecting && <LiveDialog live={{ ...liveInfo, ...live }} onClose={() => setConnecting(false)} />}
      {isJobs ? (
        <main className="workspace workspace-jobs">
          <h1 className="visually-hidden">Job applications</h1>
          <div className="editor jobs-view">
            <DocSwitch doc={doc} onChange={setDoc} />
            <div className="editor-body" id="editor-panel" tabIndex={-1}>
              <JobTracker library={library} store={jobs} />
            </div>
          </div>
        </main>
      ) : (
      <main className="workspace" data-view={view}>
        <h1 className="visually-hidden">Resume editor</h1>
        <div className="editor">
          <DocSwitch doc={doc} onChange={setDoc} />
          <MovedNotice />
          <ReviewChanges {...review.panel} />
          {/* On the letter, the mode only sets the look (the letter matches the resume). */}
          <ModeSwitch mode={mode.id} template={resume.theme.template} onChange={changeMode} legend={isLetter ? "Look, matching the resume" : "Resume for"} />
          {isLetter ? (
            <div className="editor-body" id="editor-panel" tabIndex={-1}>
              <LetterEditor letter={resume.letter} onChange={store.setLetter} personName={name} language={resume.theme.language} />
            </div>
          ) : (
          <>
          <SectionNav
            active={section}
            onSelect={setSection}
            filled={filled}
            order={order}
            hidden={resume.sections.hidden}
            labels={labels}
          >
            <SectionArranger
              order={order}
              hidden={resume.sections.hidden}
              labels={labels}
              addable={OPTIONAL_SECTIONS.filter((id) => !order.includes(id))}
              custom={resume.sections.order !== null}
              modeLabel={mode.label}
              onMove={store.moveSection}
              onToggle={store.toggleSection}
              newPage={resume.sections.newPage}
              canStartPage={(sid) => !inSideColumn(template, sid)}
              onNewPage={store.toggleNewPage}
              onReset={store.resetSections}
              onAdd={(kind) => setSection(store.addSection(kind))}
              onRemove={store.removeSection}
            />
          </SectionNav>
          <div
            className="editor-body"
            id="editor-panel"
            role="tabpanel"
            tabIndex={-1}
            aria-labelledby={`tab-${section}`}
          >
            {resume.sections.hidden.includes(section) && (
              <p className="hidden-note" role="note">
                <span>This section is hidden from your resume. What you write here is kept.</span>
                <button type="button" className="btn btn-secondary" onClick={() => store.toggleSection(section)}>
                  Show on resume
                </button>
              </p>
            )}
            <ReviewContext.Provider value={review.places}>
              <Editor section={section} store={store} mode={mode} />
            </ReviewContext.Provider>
          </div>
          </>
          )}
        </div>
        <section className="preview-pane" aria-label="Resume preview" tabIndex={0}>
          <div className="preview-bar">
            <dl className="preview-facts">
              <div>
                <dt>Sheet</dt>
                <dd>
                  {paper.label}, {paper.size}
                </dd>
              </div>
              <div className="preview-template">
                <dt>Template</dt>
                <dd>
                  <button type="button" className="tpl-trigger" onClick={openGallery} aria-haspopup="dialog">
                    {template.label}
                    <span className="visually-hidden">, {template.layout === "two-column" ? "two columns" : "one column"}. Change template</span>
                    <Icon name="down" />
                  </button>
                </dd>
              </div>
              <div>
                <dt>Length</dt>
                <dd className={pages > maxPages ? "page-count is-over" : "page-count"} aria-live="polite">
                  {pages === 1 ? "1 page" : `${pages} pages`}
                </dd>
              </div>
            </dl>
            <span className="print-hint">
              <Icon name="printer" />
              For a PDF, choose “Save as PDF” when printing.
            </span>
          </div>
          {/* Keyed by document, so Paper re-measures the one now showing. */}
          {/* The browser's own Print, and the engine's PDF, take the size from here; app.css has A4. */}
          <style>{`@media print { @page { size: ${paper.css}; } }`}</style>
          <Paper onPages={setPages} key={doc} paper={paper}>
            {isLetter ? <CoverLetter resume={resume} ref={previewRef} /> : <ResumePreview resume={resume} ref={previewRef} />}
            {empty && (
              <div className="sheet-empty">
                <strong>{isLetter ? "Your cover letter starts here" : "Your resume starts here"}</strong>
                <span>
                  {isLetter
                    ? "Write the letter on the left. Your name and contacts come from the resume."
                    : "Fill in your profile and it appears on this page as you type."}
                </span>
              </div>
            )}
          </Paper>
        </section>
        <ViewSwitch view={view} onChange={setView} />
        <TemplateGallery
          open={gallery}
          onClose={() => setGallery(false)}
          resume={resume}
          onPick={(t) => store.setTheme({ template: t })}
          onApplyStyle={store.applyStyle}
        />
      </main>
      )}
      <UndoToast {...undo} />
      <Tooltips />
    </div>
  );
}

// Keeps the list of resumes and which one is open.
function Homepage() {
  const [index, setIndex] = useState(() => loadIndex());
  const [deleted, setDeleted] = useState(null); // the last deleted resume, for undo
  const [generation, setGeneration] = useState(0);
  const dismissDeleted = useCallback(() => setDeleted(null), []);
  useEffect(() => {
    saveIndex(index);
  }, [index]);

  // create and remove write storage, so they run here, once, not inside an
  // updater (StrictMode calls updaters twice).
  const library = useMemo(
    () => ({
      index,
      open: (id) => setIndex((i) => ({ ...i, active: id })),
      // Returns false when there was no room for the copy. onScreen: see Workspace.
      create: (from, onScreen) => {
        const next = createResume(index, from ? { from, name: copyName(index, from, onScreen), resume: onScreen } : {});
        if (next === index) return false;
        setIndex(next);
        return true;
      },
      rename: (id, name) => setIndex((i) => renameResume(i, id, name)),
      remove: (id) => {
        const result = deleteResumeWithUndo(index, id);
        setDeleted(result.deleted);
        setIndex(result.index);
        setGeneration((g) => g + 1);
      },
      deleted,
      undoDelete: () => {
        if (!deleted) return;
        setIndex(undeleteResume(index, deleted));
        setDeleted(null);
        setGeneration((g) => g + 1);
      },
      dismissDeleted,
      backup: (id, onScreen) => backupFile(id, index.items.find((i) => i.id === id)?.name ?? "", undefined, onScreen),
      jsonResume: (id, onScreen) => jsonResumeFile(id, index.items.find((i) => i.id === id)?.name ?? "", undefined, onScreen),
      plainText: (id, onScreen) => plainTextFile(id, index.items.find((i) => i.id === id)?.name ?? "", undefined, onScreen),
      // The Word writer loads only when it's used, so it stays out of the main bundle.
      word: async (id, onScreen) => {
        const { filename, resume } = wordSource(id, index.items.find((i) => i.id === id)?.name ?? "", undefined, onScreen);
        const [docx, { docxBlob }] = await Promise.all([import("docx"), import("../resume/docx")]);
        return { filename, blob: await docxBlob(resume, docx) };
      },
      // Throws with a message for the user if the file isn't usable.
      restore: (text) => setIndex(importResume(index, parseBackup(text))),
    }),
    [index, deleted, dismissDeleted]
  );

  // The editor remounts on every switch, delete and undo, so it always reads
  // what's in storage (deleting the only resume keeps the same id).
  return <Workspace key={`${index.active}:${generation}`} storageKey={keyFor(index.active)} resumeId={index.active} library={library} />;
}

// Reviewing an agent's changes (resume/review.js): the resume before the
// agent's edit is kept in storage until every change is kept or undone.
// Undoing a change can itself be undone from the toast, like a removal.
function useReview(id, store, setSection) {
  const [state, setState] = useState(() => loadReview(id));
  const [undone, setUndone] = useState(null); // { label, resume } for the toast
  const { resume, replaceResume } = store;
  const changes = useMemo(() => {
    if (!state) return [];
    const kept = new Set(state.kept);
    return diffResumes(state.before, resume).filter((c) => !kept.has(c.key));
  }, [state, resume]);
  // Every change kept or undone: the review is over.
  useEffect(() => {
    if (state && !changes.length) {
      saveReview(id, null);
      setState(null);
    } else if (state) saveReview(id, state);
  }, [state, changes.length, id]);

  const keep = useCallback((keys) => setState((s) => s && { ...s, kept: [...s.kept, ...keys] }), []);
  const revert = useCallback(
    (next, label) => {
      setUndone({ label, resume });
      replaceResume(next);
    },
    [resume, replaceResume]
  );
  const dismissUndone = useCallback(() => setUndone(null), []);
  // An edit from a connected agent: review it against the resume as it was
  // before the agent's first unreviewed change.
  const applyAgentEdit = useCallback(
    (next) => {
      setState((s) => s ?? { before: resume, kept: [] });
      replaceResume(next);
    },
    [resume, replaceResume]
  );
  return {
    applyAgentEdit,
    places: useMemo(() => changedPlaces(changes), [changes]),
    undone,
    dismissUndone,
    redo: () => {
      if (undone) replaceResume(undone.resume);
      setUndone(null);
    },
    panel: {
      changes,
      onKeep: (c) => keep([c.key]),
      onKeepAll: () => keep(changes.map((c) => c.key)),
      onUndo: (c) => revert(revertChange(resume, c), "Change undone"),
      onUndoAll: () => revert(revertAll(resume, changes), "Changes undone"),
      onShow: (c) => {
        const [first, second] = c.path;
        if (first === "custom") setSection(c.id ?? second);
        else if (first === "info" || ENTRY_EDITORS[first] || TAG_EDITORS[first]) setSection(first);
      },
    },
  };
}

// "Jane Doe (copy)": a duplicate is named after what it was copied from.
function copyName(index, from, onScreen) {
  const item = index.items.find((i) => i.id === from);
  return `${describe(item, undefined, onScreen).title} (copy)`;
}

export default Homepage;
