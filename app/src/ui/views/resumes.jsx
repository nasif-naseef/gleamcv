import { useEffect, useRef, useState } from "react";
import { useApp } from "../context";
import { Button, Field, ListRow, Notice, Rows, Subheading, TextButton } from "../controls";
import { Icon } from "../icons";
import { saveBlob } from "../../component/saveBlob";
import { backupFile, describe, eraseEverything } from "../../resume/library";
import { checkFileSize } from "../../import/errors.js";
import { isResumeEmpty } from "../../resume/model";
import { downloadText } from "../safety/backup";
import { forgetFile } from "../safety/fileSave";
import ViewFrame from "../ViewFrame";
import "../finish/resumes.css";

const UNSAVED = "Your latest changes are not saved because the device is full. Save a backup file first, then try again.";
const NO_ROOM = "There is not enough storage space left to make a copy. Save a backup file instead.";
const plain = "text/plain;charset=utf-8";

// Your resumes: switch, start a new one, copy, rename, and keep them safe (a file, a backup, other
// formats). Clearing and deleting are at the very bottom, apart from the rest, and can be undone.
export default function View() {
  const app = useApp();
  const { library, safety, resume } = app;
  const { index } = library;
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const file = useRef(null);
  const current = index.items.find((i) => i.id === index.active);
  // The open resume is described from what is on screen: when the device is full the stored copy is older.
  const items = index.items.map((item) => ({ item, ...describe(item, window.localStorage, item.id === index.active ? resume : undefined) }));

  // Switching, a new resume, deleting and opening a file reload the editor from storage, which
  // would drop what is on screen while the device is full: each asks for a backup file first.
  const wouldLose = app.saveState === "failed" && !safety.backedUp;
  const guarded = (fn) => () => {
    setNote("");
    if (wouldLose) return setError(UNSAVED);
    setError("");
    return fn();
  };

  // Files are made from what is on screen: when the device is full the stored copy is older.
  const download = (make, type = "application/json") => {
    const { filename, text } = make(index.active, resume);
    downloadText(filename, text, type);
  };
  const saveFile = () => {
    safety.backupNow();
    setError("");
    setNote("Saved. Keep the file somewhere safe: it is a full copy of this resume.");
  };
  const saveWord = async () => {
    setNote("Preparing the Word file…");
    try {
      const { filename, blob } = await library.word(index.active, resume);
      saveBlob(filename, blob);
      setNote("Saved the Word file.");
    } catch {
      setNote("");
      setError("Could not make the Word file. Check your connection and try again.");
    }
  };
  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(library.plainText(index.active, resume).text);
      setNote("Copied. Paste it into the application form.");
    } catch {
      setNote("");
      setError("Could not copy. Use Save as text instead.");
    }
  };

  // A PDF printed by the gleamcv command line carries its backup file.
  const fileText = async (picked) => {
    checkFileSize(picked); // before any read, for a PDF too
    if (picked.type !== "application/pdf" && !/\.pdf$/i.test(picked.name)) {
      return picked.text();
    }
    const { sourceFromPdf } = await import("../../resume/pdfSource.js");
    return sourceFromPdf(new Uint8Array(await picked.arrayBuffer()));
  };
  const onFile = async (e) => {
    const picked = e.target.files?.[0];
    e.target.value = ""; // choosing the same file again still fires
    if (!picked) return;
    try {
      library.restore(await fileText(picked));
      setError("");
      app.go("write");
    } catch (err) {
      setNote("");
      setError(err.message);
    }
  };

  const duplicate = () => {
    setNote("");
    if (!library.create(index.active, resume)) return setError(NO_ROOM);
    setError("");
    return app.go("write");
  };
  // A live session belongs to the open resume. Deleting that resume, or erasing everything, stops it too.
  const sessionOpen = ["starting", "live", "unreachable", "stopping", "unstopped"].includes(app.live?.status);
  const [confirm, setConfirm] = useState(null); // "delete" | "erase"
  const keep = useRef(null);
  const triggers = { delete: useRef(null), erase: useRef(null) }; // the button that opened each confirm
  useEffect(() => {
    if (confirm) keep.current?.focus();
  }, [confirm]);
  // Escape closes only the confirm and hands focus back to the button that opened it.
  const closeOnEscape = (e) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    setConfirm(null);
    triggers[confirm]?.current?.focus();
  };
  // False when the server could not confirm it: nothing is deleted that time, and a second try goes on anyway.
  const stopSession = async () => {
    if (!sessionOpen) return true;
    const triedBefore = app.live.status === "unstopped";
    if ((await app.live.end()) || triedBefore) return true;
    setError(`The live session could not be stopped, so nothing was deleted. Check your connection and try again. If it fails twice, the resume here is deleted anyway, and the server deletes its copy within ${app.live.idleMinutes ?? 30} minutes.`);
    setConfirm(null);
    return false;
  };
  const remove = guarded(() => {
    if (sessionOpen) return setConfirm("delete");
    return library.remove(index.active);
  });
  const reallyDelete = async () => {
    setConfirm(null);
    if (!(await stopSession())) return;
    library.remove(index.active);
  };
  // One backup file for each resume, from what is on screen for the open one.
  const saveEveryBackup = () => {
    for (const item of index.items) {
      const onScreen = item.id === index.active ? resume : undefined;
      const { filename, text } = backupFile(item.id, item.name, window.localStorage, onScreen);
      downloadText(filename, text);
    }
    setNote(`Saved ${index.items.length === 1 ? "a backup file" : `${index.items.length} backup files`}.`);
  };
  const reallyErase = async () => {
    if (!(await stopSession())) return;
    eraseEverything();
    forgetFile();
    try {
      window.location.reload();
    } catch {
      // The page stays as it is; what was kept is gone.
    }
  };
  const lastBackup = safety.backupLine;
  const status = {
    ok: `Saving to ${safety.file.name}.`,
    saving: `Saving to ${safety.file.name}…`,
    "needs-permission": `${safety.file.name} needs your permission to keep saving.`,
    failed: safety.file.error ? `Could not save to ${safety.file.name || "the file"}: ${safety.file.error}.` : "Could not save to the file.",
  }[safety.file.status];

  return (
    <ViewFrame title="Your resumes" dock={false} sheet="full" className="resumes-view" next={{ label: "Back to writing", onClick: () => app.go("write") }} note={<span className="resumes-count">{index.items.length === 1 ? "1 resume" : `${index.items.length} resumes`}</span>}>
      {error && (
        <Notice tone="error" onClose={() => setError("")}>
          {error}
        </Notice>
      )}
      <Rows>
        {items.map(({ item, title, mode, person }) => {
          // The label names what the row shows, so a voice command can say it as it reads.
          const detail = `${mode}${person && person !== title ? ` · ${person}` : ""}`;
          return (
            <ListRow
              key={item.id}
              title={title}
              detail={detail}
              aria-current={item.id === index.active ? "true" : undefined}
              aria-label={`${title}, ${detail}${item.id === index.active ? ", open now" : ""}`}
              trailing={item.id === index.active ? <Icon name="check" size={18} /> : null}
              onClick={() => {
                if (item.id === index.active) return app.go("write");
                return guarded(() => {
                  library.open(item.id);
                  app.go("write");
                })();
              }}
            />
          );
        })}
      </Rows>
      <div className="resumes-actions">
        <Button variant="line" icon="plus" onClick={guarded(() => app.newResume())}>
          New resume
        </Button>
        <Button variant="line" icon="copy" onClick={duplicate}>
          Duplicate
        </Button>
        <Button variant="line" icon="file" onClick={guarded(() => app.go("import"))}>
          Bring in an old resume
        </Button>
      </div>

      <Field label="Name this resume" value={current?.name ?? ""} placeholder={resume.info.name.trim() || "Frontend roles"} onChange={(v) => library.rename(index.active, v)} />

      <Subheading>Send it or save it</Subheading>
      <div className="resumes-actions">
        <Button variant="line" icon="link" onClick={() => app.go("share")}>
          Share by link
        </Button>
        <Button variant="line" icon="save" onClick={saveWord}>
          Save as Word
        </Button>
        <Button variant="line" icon="copy" onClick={copyText}>
          Copy as plain text
        </Button>
      </div>
      <details className="resumes-more">
        <summary>Other formats</summary>
        <div className="resumes-actions">
          <Button variant="line" icon="save" onClick={() => download(library.plainText, plain)}>
            Save as text
          </Button>
          <Button variant="line" icon="save" onClick={() => download(library.jsonResume)}>
            Save as JSON Resume
          </Button>
        </div>
        <p className="resumes-text">Text and Word are one column, for forms that ask for them. JSON Resume is for other resume tools: your own sections and the look are not part of it.</p>
      </details>
      <p className="resumes-text" role="status">
        {note}
      </p>

      <Subheading>Backup</Subheading>
      <p className="resumes-text">Your resumes live only in this browser. A backup file survives clearing it, and moves a resume to another computer.</p>
      <div className="resumes-actions">
        <Button variant="line" icon="save" onClick={saveFile}>
          Save a backup
        </Button>
        <Button variant="line" icon="file" onClick={guarded(() => file.current?.click())}>
          Open a backup
        </Button>
        <input ref={file} type="file" accept="application/json,.json,application/pdf,.pdf" hidden aria-label="Open a resume backup file" onChange={onFile} />
      </div>
      <p className="resumes-text">{lastBackup}</p>
      {safety.file.supported && (
        <>
          {safety.file.status === "off" ? (
            <TextButton icon="file" onClick={safety.file.choose}>
              Keep a file up to date as I write
            </TextButton>
          ) : (
            <div className="resumes-file">
              <p className="resumes-text" role="status">
                {status}
              </p>
              {safety.file.status === "needs-permission" && (
                <Button variant="line" onClick={safety.file.allow}>
                  Keep saving
                </Button>
              )}
              {safety.file.status === "failed" && (
                <Button variant="line" onClick={safety.file.retry}>
                  Try again
                </Button>
              )}
              <TextButton onClick={safety.file.stop}>Stop saving to a file</TextButton>
            </div>
          )}
          <p className="resumes-text">You choose where the file goes. Works in Chrome and Edge.</p>
        </>
      )}

      <div className="resumes-danger">
        <Subheading>Clear or delete</Subheading>
        <p className="resumes-text">Clear and delete can be undone for a few seconds afterwards. Clear also keeps a copy of the old resume in this list.</p>
        <div className="resumes-actions">
          <Button
            variant="danger"
            icon="x"
            onClick={guarded(() => {
              // The old resume stays in the list, so words typed after Clear never cost it.
              if (!isResumeEmpty(resume)) library.keepCopy(`${current ? describe(current, window.localStorage, resume).title : "Resume"} (before clearing)`, resume);
              app.reset();
              app.go("write");
            })}
          >
            Clear this resume
          </Button>
          <Button ref={triggers.delete} variant="danger" icon="trash" onClick={remove}>
            Delete this resume
          </Button>
        </div>
        {confirm === "delete" && (
          <div className="resumes-confirm" role="alertdialog" onKeyDown={closeOnEscape} aria-labelledby="confirm-title" aria-describedby="confirm-text">
            <h3 id="confirm-title">Delete this resume?</h3>
            <p id="confirm-text" className="resumes-text">
              A live session is open for it, so your AI can still read it and change it. Deleting the resume stops that session as well, and its copy on the server is deleted.
            </p>
            <div className="resumes-actions">
              <Button ref={keep} variant="line" onClick={() => setConfirm(null)}>
                Keep it
              </Button>
              <Button variant="danger" icon="trash" onClick={reallyDelete}>
                Delete and stop the session
              </Button>
            </div>
          </div>
        )}
        <Subheading>Erase everything</Subheading>
        <p className="resumes-text">For a shared or borrowed computer: removes everything GleamCV kept in this browser, in one step.</p>
        <div className="resumes-actions">
          <Button ref={triggers.erase} variant="danger" icon="trash" onClick={guarded(() => setConfirm("erase"))}>
            Erase everything in this browser
          </Button>
        </div>
        {confirm === "erase" && (
          <div className="resumes-confirm" role="alertdialog" onKeyDown={closeOnEscape} aria-labelledby="confirm-title" aria-describedby="confirm-text">
            <h3 id="confirm-title">Erase everything in this browser?</h3>
            <p id="confirm-text" className="resumes-text">
              This removes {index.items.length === 1 ? "your resume" : `all ${index.items.length} resumes`}, your applications, the changes waiting to be reviewed, the hints you put away, your look settings and the link to the file you keep saving to
              {sessionOpen ? ", and it stops the live session that is open" : ""}. Files you saved yourself are not touched. It cannot be undone.
            </p>
            <div className="resumes-actions">
              <Button variant="line" icon="save" onClick={saveEveryBackup}>
                {index.items.length === 1 ? "Save a backup file of each resume (1 file)" : `Save a backup file of each resume (${index.items.length} files)`}
              </Button>
            </div>
            <div className="resumes-actions">
              <Button ref={keep} variant="line" onClick={() => setConfirm(null)}>
                Keep everything
              </Button>
              <Button variant="danger" icon="trash" onClick={reallyErase}>
                Erase everything
              </Button>
            </div>
          </div>
        )}
      </div>
    </ViewFrame>
  );
}
