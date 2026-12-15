import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./icons";
import { describe } from "../resume/library";
import ShareDialog from "./ShareDialog";

// Which resume is open, and the others in this browser: open, add, copy,
// rename, delete. A native popover hanging from the brand, top left.
// Resume details are read from storage only while the panel is open.
function ResumeSwitcher({ library, currentName }) {
  const { index, open, create, rename, remove, backup, jsonResume, restore } = library;
  const id = useId();
  const panelId = `resumes-${id}`;
  const panelRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [importError, setImportError] = useState("");
  const [sharing, setSharing] = useState(null); // { resume, name } while the share dialog is open
  const fileRef = useRef(null);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const onToggle = (e) => {
      setIsOpen(e.newState === "open");
      if (e.newState !== "open") setImportError("");
    };
    panel.addEventListener("toggle", onToggle);
    return () => panel.removeEventListener("toggle", onToggle);
  }, []);

  const items = isOpen ? index.items.map((item) => describe(item)) : [];
  const current = index.items.find((i) => i.id === index.active);
  const title = current?.name.trim() || currentName.trim() || "Untitled resume";
  const close = () => panelRef.current?.hidePopover?.();

  const download = (make = backup) => {
    const { filename, text } = make(index.active);
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: filename });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // picking the same file again still fires
    if (!file) return;
    try {
      restore(await file.text());
      setImportError("");
      close();
    } catch (err) {
      setImportError(err.message);
    }
  };

  const confirmDelete = () => {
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
        <ul className="resume-list">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="resume-item"
                aria-current={item.id === index.active ? "true" : undefined}
                onClick={() => {
                  close();
                  if (item.id !== index.active) open(item.id);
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
          <button type="button" className="btn btn-secondary" onClick={() => (close(), create())}>
            <Icon name="plus" />
            New
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => (close(), create(index.active))}>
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
          Everything stays in this browser. Save a file to keep a copy, or to move a resume to another computer. Open file also reads JSON Resume files from other resume builders.
        </p>
        <div className="resume-actions resume-actions-2">
          <button type="button" className="btn btn-secondary" onClick={() => download()}>
            <Icon name="download" />
            Save file
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" />
            Open file
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            aria-label="Open a resume backup file"
            onChange={onFile}
          />
        </div>
        <button
          type="button"
          className="btn btn-secondary resume-json"
          onClick={() => {
            const { resume, name } = JSON.parse(backup(index.active).text);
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
