import { useRef, useState } from "react";
import { useApp } from "../context";
import { Button, Field, ListRow, Notice, Rows, Subheading, TextButton } from "../controls";
import { Icon } from "../icons";
import { saveBlob } from "../../component/saveBlob";
import { describe } from "../../resume/library";
import { isResumeEmpty } from "../../resume/model";
import { downloadText } from "../safety/backup";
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
    if (picked.type !== "application/pdf" && !/\.pdf$/i.test(picked.name)) return picked.text();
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
  const remove = guarded(() => library.remove(index.active));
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
      </div>

      <Field label="Name this resume" value={current?.name ?? ""} placeholder={resume.info.name.trim() || "Frontend roles"} onChange={(v) => library.rename(index.active, v)} />

      <Subheading>Backup</Subheading>
      <p className="resumes-text">Everything stays on this device. A file is the one thing that survives clearing your browser, and it moves a resume to another computer.</p>
      <div className="resumes-actions">
        <Button variant="line" icon="save" onClick={saveFile}>
          Save file
        </Button>
        <Button variant="line" icon="file" onClick={guarded(() => file.current?.click())}>
          Open file
        </Button>
        <input ref={file} type="file" accept="application/json,.json,application/pdf,.pdf" hidden aria-label="Open a resume backup file" onChange={onFile} />
      </div>
      <p className="resumes-text">{lastBackup} Open file also reads JSON Resume files and PDFs printed by the gleamcv command line tool.</p>
      {safety.file.supported && (
        <>
          {safety.file.status === "off" ? (
            <TextButton icon="file" onClick={safety.file.choose}>
              Save to a file by itself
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
          <p className="resumes-text">Chrome and Edge can keep a file up to date as you write. You choose where it goes.</p>
        </>
      )}

      <Subheading>Share and other formats</Subheading>
      <div className="resumes-actions">
        <Button variant="line" icon="link" onClick={() => app.go("share")}>
          Share by link
        </Button>
        <Button variant="line" icon="save" onClick={saveWord}>
          Save as Word
        </Button>
        <Button variant="line" icon="save" onClick={() => download(library.plainText, plain)}>
          Save as text
        </Button>
        <Button variant="line" icon="save" onClick={() => download(library.jsonResume)}>
          Save as JSON Resume
        </Button>
        <Button variant="line" icon="copy" onClick={copyText}>
          Copy as plain text
        </Button>
      </div>
      <p className="resumes-text" role="status">
        {note || "Text and Word are one column, in the page language and section order, for forms that want them. JSON Resume is for other tools: custom sections and the look are not part of it."}
      </p>

      <div className="resumes-danger">
        <Subheading>Clear or delete</Subheading>
        <p className="resumes-text">Both can be undone for a few seconds afterwards. Clear also keeps a copy of the old resume in this list.</p>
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
          <Button variant="danger" icon="trash" onClick={remove}>
            Delete this resume
          </Button>
        </div>
      </div>
    </ViewFrame>
  );
}
