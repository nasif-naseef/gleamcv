import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./icons";
import { describe } from "../resume/library";
import ShareDialog from "./ShareDialog";
import { saveBlob } from "./saveBlob";

const UNSAVED = "Your latest changes aren't saved because storage is full. Save a backup file first, then try again.";
const NO_ROOM = "There isn't enough storage space left to make a copy. Save a backup file instead.";

// Which resume is open, and the others in this browser: open, add, copy,
// rename, delete. A native popover hanging from the brand, top left.
// Resume details are read from storage only while the panel is open.
// unsaved: while the last write failed, { resume, backedUp, markBackedUp }: what
// is on screen, which storage doesn't have, and whether a backup file of it was saved.
function ResumeSwitcher({ library, currentName, unsaved = null }) {
  const { index, open, create, rename, remove, backup, jsonResume, plainText, word, restore } = library;
  const id = useId();
  const panelId = `resumes-${id}`;
  const panelRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [importError, setImportError] = useState("");
  const [blocked, setBlocked] = useState("");
  const [sharing, setSharing] = useState(null); // { resume, name } while the share dialog is open
  const [exportNote, setExportNote] = useState("");
  const fileRef = useRef(null);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const onToggle = (e) => {
      setIsOpen(e.newState === "open");
      if (e.newState !== "open") {
        setImportError("");
        setBlocked("");
        setExportNote("");
      }
    };
    panel.addEventListener("toggle", onToggle);
    return () => panel.removeEventListener("toggle", onToggle);
  }, []);

  const items = isOpen ? index.items.map((item) => describe(item)) : [];
  const current = index.items.find((i) => i.id === index.active);
  const title = current?.name.trim() || currentName.trim() || "Untitled resume";
  const close = () => panelRef.current?.hidePopover?.();

  // While the last write failed, what is on screen isn't stored: files, copies
  // and the share link are made from it, not from the stored copy.
  const onScreen = unsaved?.resume;
  // Switching, a new resume, delete and open file reload the editor from storage,
  // which would drop what is on screen, so each asks for a backup file first.
  const wouldLose = () => Boolean(unsaved) && !unsaved.backedUp;

  const download = (make = backup, type = "application/json") => {
    const { filename, text } = make(index.active, onScreen);
    saveBlob(filename, new Blob([text], { type }));
    if (make === backup && unsaved) {
      unsaved.markBackedUp();
      setBlocked("");
      setImportError((e) => (e === UNSAVED ? "" : e));
    }
  };
  const saveWord = async () => {
    setExportNote("Preparing the Word file…");
    try {
      const { filename, blob } = await word(index.active, onScreen);
      saveBlob(filename, blob);
      setExportNote("");
    } catch {
      setExportNote("Couldn't make the Word file. Check your connection and try again.");
    }
  };
  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(plainText(index.active, onScreen).text);
      setExportNote("Copied. Paste it into the application form.");
    } catch {
      setExportNote("Couldn't copy. Use Save as text instead.");
    }
  };

  // A PDF printed by the shortlist-resume engine carries its backup file;
  // the reader is loaded only when someone opens a PDF.
  const fileText = async (file) => {
    if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) return file.text();
    const { sourceFromPdf } = await import("../resume/pdfSource.js");
    return sourceFromPdf(new Uint8Array(await file.arrayBuffer()));
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // picking the same file again still fires
    if (!file) return;
    try {
      restore(await fileText(file));
      setImportError("");
      close();
    } catch (err) {
      setImportError(err.message);
    }
  };

  const confirmDelete = () => {
    if (wouldLose()) return setBlocked(UNSAVED);
    const message =
      index.items.length > 1
        ? `Delete “${title}”? You can undo it for a few seconds afterwards.`
        : `Delete “${title}”? It's your only resume, so you'll start again with a blank one. You can undo it for a few seconds afterwards.`;
    if (window.confirm(message)) {
      close();
      remove(index.active);
    }
  };

  return (
    <>
      <button
        type="button"
        className="resume-switch"
        popoverTarget={panelId}
        onClick={() => setIsOpen(true)}
        aria-label={`Resume: ${title}. Switch or manage resumes`}
        data-tip="Your resumes in this browser"
      >
        <span className="resume-switch-name">{title}</span>
        {index.items.length > 1 && <span className="resume-switch-count">{index.items.length}</span>}
        <Icon name="down" />
      </button>
      <div ref={panelRef} id={panelId} popover="auto" className="resumes-panel" aria-label="Your resumes">
        <h2 className="group-title">Your resumes</h2>
        {blocked && (
          <p className="field-error" role="alert">
            {blocked}
          </p>
        )}
        <ul className="resume-list">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="resume-item"
                aria-current={item.id === index.active ? "true" : undefined}
                onClick={() => {
                  if (item.id === index.active) return close();
                  if (wouldLose()) return setBlocked(UNSAVED);
                  close();
                  open(item.id);
                }}
              >
                <span className="resume-item-title">{item.title}</span>
                <span className="resume-item-meta">
                  {item.mode}
                  {item.person && item.person !== item.title ? ` · ${item.person}` : ""}
                </span>
                {item.id === index.active && <Icon name="check" />}
              </button>
            </li>
          ))}
        </ul>

        <div className="field resume-rename">
          <label className="field-label" htmlFor={`${panelId}-name`}>
            Name this resume
          </label>
          <input
            id={`${panelId}-name`}
            className="input"
            value={current?.name ?? ""}
            placeholder={currentName.trim() || "e.g. Frontend roles"}
            onChange={(e) => rename(index.active, e.target.value)}
          />
        </div>

        <div className="resume-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              if (wouldLose()) return setBlocked(UNSAVED);
              close();
              create();
            }}
          >
            <Icon name="plus" />
            New
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => (create(index.active, onScreen) ? close() : setBlocked(NO_ROOM))}>
            <Icon name="copy" />
            Duplicate
          </button>
          <button type="button" className="btn btn-danger-ghost" onClick={confirmDelete}>
            <Icon name="trash" />
            Delete
          </button>
        </div>

        <h2 className="group-title">Backup</h2>
        <p className="arrange-note">
          Your resumes are kept in this browser; only a live AI session keeps a copy on the server. Save a file to keep a copy, or to move a resume to another computer. Open file also reads JSON Resume files from other resume builders, and PDFs printed by the shortlist-resume command line tool.
        </p>
        <div className="resume-actions resume-actions-2">
          <button type="button" className="btn btn-secondary" onClick={() => download()}>
            <Icon name="download" />
            Save file
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => (wouldLose() ? setImportError(UNSAVED) : fileRef.current?.click())}>
            <Icon name="upload" />
            Open file
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json,application/pdf,.pdf"
            hidden
            aria-label="Open a resume backup file"
            onChange={onFile}
          />
        </div>
        <button
          type="button"
          className="btn btn-secondary resume-json"
          onClick={() => {
            const { resume, name } = JSON.parse(backup(index.active, onScreen).text);
            close();
            setSharing({ resume, name });
          }}
        >
          <Icon name="link" />
          Share by link
        </button>
        <button type="button" className="btn btn-secondary resume-json" onClick={() => download(jsonResume)}>
          <Icon name="download" />
          Save as JSON Resume
        </button>
        <p className="arrange-note">For other resume tools. Custom sections and the look aren't part of that format.</p>
        <h2 className="group-title">Other formats</h2>
        <div className="resume-actions resume-actions-2">
          <button type="button" className="btn btn-secondary" onClick={saveWord}>
            <Icon name="download" />
            Save as Word
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => download(plainText, "text/plain;charset=utf-8")}>
            <Icon name="download" />
            Save as text
          </button>
        </div>
        <button type="button" className="btn btn-secondary resume-json" onClick={copyText}>
          <Icon name="copy" />
          Copy as plain text
        </button>
        <p className="arrange-note" role="status">
          {exportNote || "One column, in the page language and section order. For forms that want Word or pasted text."}
        </p>
        {importError && (
          <p className="field-error" role="alert">
            {importError}
          </p>
        )}
      </div>
      {sharing && <ShareDialog resume={sharing.resume} name={sharing.name} onClose={() => setSharing(null)} />}
    </>
  );
}

export default ResumeSwitcher;
