import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useApp } from "../context";
import { Area, Button, ListRow, Notice, Rows, Subheading, TextButton } from "../controls";
import { Icon } from "../icons";
import { isResumeEmpty } from "../../resume/model";
import { clearDraft, labelOf, loadDraft, makeDraft, nextTodo, pageOf, partState, progress, saveDraft, stateOf, stepsOf, withState } from "../../import/draft";
import ViewFrame from "../ViewFrame";
import { LeftoverLines, StepFields } from "./import-steps";
import "./import.css";

// Bringing in an old resume. The file is read in this tab and goes nowhere else. What was found is checked
// one part at a time; the page on the right builds up as parts are confirmed, in a new resume, so nothing
// already written is changed. Leaving half way keeps the progress (see import/draft.js).

const ACCEPT = ".pdf,.docx,.txt,.zip,.csv,.json,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/zip,text/csv,application/json";

// When the page already has writing, a new resume is made for the import. That swaps the whole editor
// for the new resume's, so the file we read waits here to be picked up by the screen that comes next.
let carried = null;

const baseName = (name) => name.replace(/\.[^.]+$/, "") || "resume";

const kindLine = {
  pdf: "read on this device",
  docx: "read on this device",
  linkedin: "read on this device",
};

function Choose({ onPick, onPaste, error, resume }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [text, setText] = useState("");
  const pick = (list) => {
    const files = [...(list ?? [])];
    if (files.length) onPick(files);
  };
  return (
    <>
      <p className="lede view-lede">Choose the file. It is read on this device and goes nowhere else.</p>
      {error && (
        <Notice tone="error" title={error.title}>
          {error.help}
        </Notice>
      )}
      <div
        className="import-drop"
        data-over={over ? "" : undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          pick(e.dataTransfer?.files);
        }}
      >
        <input
          ref={input}
          className="import-file"
          type="file"
          accept={ACCEPT}
          multiple
          aria-label="Choose a file to bring in"
          onChange={(e) => {
            pick(e.target.files);
            e.target.value = "";
          }}
        />
        <Button variant="solid" icon="file" onClick={() => input.current?.click()}>
          Choose a file
        </Button>
        <p>Or drop it here.</p>
      </div>
      {pasting ? (
        <div className="import-paste">
          <Area label="Your resume text" hint="Paste it here. It is read on this device and goes nowhere else." formatting={false} rows={6} value={text} onChange={setText} placeholder={"Maya Okafor\nExperience\nSenior Product Manager  Apr 2022 - Present"} data-field="paste" />
          <div className="import-actions">
            <Button variant="solid" disabled={!text.trim()} onClick={() => onPaste(text)}>
              Read this text
            </Button>
            <TextButton onClick={() => setPasting(false)}>Choose a file instead</TextButton>
          </div>
        </div>
      ) : (
        <TextButton icon="file" className="import-paste-link" onClick={() => setPasting(true)}>
          Paste the text instead
        </TextButton>
      )}
      <div>
        <Subheading>What we can read</Subheading>
        <ul className="import-kinds">
          <li><b>A PDF</b> of your resume, or LinkedIn's Save to PDF.</li>
          <li><b>A Word file</b> (.docx), or <b>a text file</b> (.txt).</li>
          <li><b>LinkedIn's data export</b>: the zip, or its .csv files together. On LinkedIn, open Settings, then Data privacy, then Get a copy of your data.</li>
          <li><b>A GleamCV backup</b> or a PDF printed by GleamCV opens as it was.</li>
        </ul>
      </div>
      {resume && <p className="lede">Your page already has writing on it. The old resume will come in as a new resume, so nothing is changed.</p>}
    </>
  );
}

export default function View() {
  const app = useApp();
  const [draft, setDraft] = useState(() => {
    if (carried) return { ...carried, base: app.resume };
    return loadDraft(app.id);
  });
  const [phase, setPhase] = useState("choose");
  const [error, setError] = useState(null);
  const heading = useRef(null);
  const { setImporting } = app;
  const lastStep = useRef(null);

  // A file read for a new resume is picked up here, once the new resume is open.
  useEffect(() => {
    if (!carried) return;
    const fresh = carried;
    carried = null;
    saveDraft(app.id, { ...fresh, base: app.resume });
    app.library.rename(app.id, `${fresh.title} (imported)`);
    // Once, when the new resume's editor first shows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // While parts are being checked the page is the person's own, however little of it is confirmed yet:
  // the faint example would look like part of their file.
  const checking = Boolean(draft);
  useEffect(() => {
    setImporting(checking);
    return () => setImporting(false);
  }, [checking, setImporting]);

  // What is confirmed so far is what the page shows, and it is kept as it changes.
  useEffect(() => {
    if (!draft?.touched) return;
    saveDraft(app.id, draft);
    app.replaceResume(pageOf(draft));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  // `source` is the files that were chosen, or { text } that was pasted.
  const begin = useCallback(
    async (source) => {
      setError(null);
      setPhase("reading");
      try {
        const pasted = !Array.isArray(source);
        const files = pasted ? [{ name: "pasted text", size: source.text.length }] : source;
        const total = files.reduce((n, f) => n + f.size, 0);
        const { readFiles, readText, understand } = await import("../../import");
        if (files.some((f) => f.size > 20 * 1024 * 1024) || total > 40 * 1024 * 1024) {
          const { problems } = await import("../../import/errors.js");
          throw problems.tooBig(20 * 1024 * 1024);
        }
        const read = pasted ? readText(source.text) : await readFiles(await Promise.all(files.map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) }))));
        if (read.kind === "backup") {
          // One of our own files opens as it was.
          app.library.restore(JSON.stringify({ format: "shortlist", version: 1, name: read.name, resume: read.resume }));
          app.toast("Opened as a new resume.");
          app.go("write");
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 0));
        const result = understand(read);
        if (!result.parts.some((p) => p.id !== "contact" || p.info.name || p.info.email)) {
          const { problems } = await import("../../import/errors.js");
          throw problems.empty();
        }
        const file = files.length === 1 ? files[0].name : "LinkedIn export";
        const title = result.parts[0]?.info?.name?.trim() || baseName(file);
        if (isResumeEmpty(app.resume)) {
          const next = { ...makeDraft(result, { file, base: app.resume }), title };
          setDraft(next);
        } else {
          carried = { ...makeDraft(result, { file, base: null }), title };
          app.library.create();
        }
        setPhase("choose");
      } catch (e) {
        setError(e?.title ? e : { title: "We couldn't read that file.", help: "It may be damaged. Try saving it again, or choose another file." });
        setPhase("choose");
      }
    },
    [app]
  );

  const steps = draft ? stepsOf(draft) : [];
  const at = draft ? Math.min(draft.at, Math.max(steps.length - 1, 0)) : 0;
  const step = steps[at];

  // Focus goes to the step's heading when it changes, so the next Tab is its first field.
  useLayoutEffect(() => {
    if (!draft || lastStep.current === null) {
      lastStep.current = draft ? at : null;
      return;
    }
    if (lastStep.current !== at) {
      lastStep.current = at;
      heading.current?.focus({ preventScroll: true });
    }
  }, [draft, at]);

  const finish = () => {
    clearDraft(app.id);
    setDraft(null);
    app.toast("Your old resume is on the page. Read it through, then choose a look.");
    // The page opens at its top, with the name, not where the last part left it.
    app.go("write/about");
  };

  const settle = (state) => {
    const next = withState(draft, step, state);
    const after = nextTodo(next, at + 1);
    if (after < 0) {
      // The page effect below does not run once the draft is cleared, so the last part is put on the page here.
      app.replaceResume(pageOf(next));
      setDraft({ ...next, at });
      finish();
      return;
    }
    setDraft({ ...next, at: after });
  };

  const edit = (fn) => setDraft((d) => {
    const next = JSON.parse(JSON.stringify(d));
    next.touched = true;
    // A change to a part we have confirmed puts it back to be confirmed again.
    fn(next.parts[step.part], step.entry);
    const part = next.parts[step.part];
    if (step.entry === null) part.state = part.state === "skipped" ? "todo" : part.state;
    return next;
  });

  if (phase === "reading") {
    return (
      <ViewFrame title="Bring in an old resume" dock={false} sheet="half">
        <p className="import-reading" role="status">
          <i aria-hidden="true" />
          Reading it on this device
        </p>
      </ViewFrame>
    );
  }

  if (!draft) {
    return (
      <ViewFrame title="Bring in an old resume" dock={false} sheet="half" note={<Button variant="quiet" onClick={() => app.go(isResumeEmpty(app.resume) ? "start" : "write")}>Back</Button>}>
        <Choose onPick={begin} onPaste={(text) => begin({ text })} error={error} resume={!isResumeEmpty(app.resume)} />
      </ViewFrame>
    );
  }

  const { checked, total } = progress(draft);
  const finished = (draft.parts.filter((p) => partState(p) !== "todo" && (step?.tail || p !== draft.parts[step?.part])) ?? []);
  const where = (p) => steps.findIndex((s) => s.part === draft.parts.indexOf(p));
  const part = step && !step.tail ? draft.parts[step.part] : null;
  const entry = part?.entries ? part.entries[step.entry] : null;
  const sure = step?.tail ? "high" : (entry ?? part)?.sure ?? "high";
  const state = step ? stateOf(draft, step) : "todo";

  return (
    <ViewFrame
      title="Here’s what we found"
      sheet="half"
      dock={false}
      note={`${checked} of ${total} checked`}
      next={{ label: step?.tail ? "Finish" : "Looks right", icon: "check", onClick: () => settle("done") }}
    >
      <p className="lede view-lede">
        From {draft.kind === "linkedin" ? "your LinkedIn export" : draft.file === "pasted text" ? "the text you pasted" : draft.file}, read on this device. Check each part before it goes on your page.
      </p>
      {draft.note === "headings" && (
        <Notice tone="warn" title="We didn’t recognise the headings in this file.">
          It may be written in a language we don’t read yet. Every line is kept: the last step lists them, and you can tick the ones you want on your page.
        </Notice>
      )}
      {finished.length > 0 && (
        <Rows>
          {finished.map((p) => (
            <ListRow
              key={p.id}
              className="import-done-row"
              title={p.title}
              detail={partState(p) === "skipped" ? "Skipped" : "Checked"}
              trailing={<Icon name={partState(p) === "skipped" ? "x" : "check"} size={18} />}
              aria-label={`${p.title}: ${partState(p) === "skipped" ? "skipped" : "checked"}. Open it again.`}
              onClick={() => setDraft({ ...draft, at: Math.max(where(p), 0) })}
            />
          ))}
        </Rows>
      )}
      {step && (
        <div className="import-step" key={`${step.part}:${step.entry}:${step.tail ?? ""}`}>
          <h2 className="sub" tabIndex={-1} ref={heading}>
            {labelOf(draft, step)}
          </h2>
          {state === "skipped" && <Notice tone="info">You skipped this part. Change anything below to bring it back, or choose Looks right.</Notice>}
          {sure === "low" && (
            <Notice tone="warn" title="We weren’t sure about this one.">
              Please read each field and fix what is wrong.
            </Notice>
          )}
          {sure === "medium" && <p className="lede">We read this, but give it a close look.</p>}
          {step.tail ? (
            <>
              <p className="lede">These lines were in your file. Tick the ones you want on your page, in a section called Other.</p>
              <LeftoverLines
                lines={draft.unplaced}
                onToggle={(i, on) => setDraft((d) => ({ ...d, touched: true, unplaced: d.unplaced.map((u, k) => (k === i ? { ...u, keep: on } : u)) }))}
              />
            </>
          ) : (
            <StepFields part={part} entry={entry} edit={edit} />
          )}
          <div className="import-actions">
            <Button variant="line" onClick={() => settle("skipped")}>
              Skip
            </Button>
            <TextButton
              icon="trash"
              className="danger"
              onClick={() => {
                clearDraft(app.id);
                setDraft(null);
              }}
            >
              Stop and keep what is on the page
            </TextButton>
          </div>
        </div>
      )}
    </ViewFrame>
  );
}
