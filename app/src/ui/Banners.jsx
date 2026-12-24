import { useEffect, useRef, useState } from "react";
import { useApp } from "./context";
import { useChrome } from "./chrome";
import { Button, Notice } from "./controls";
import { loadDraft } from "../import/draftStore.js";
import { pendingMove } from "../moveState";

// Things that need saying and cannot wait: storage blocked, another tab saved
// a newer copy, the file the resume saves to needs a nudge, the device is
// full. Each says what happened, what is safe, and what to press.
//
// They sit at the top of the panel, never over the page. All can be hidden
// except the one that asks for a choice (another tab saved a newer copy); the
// top bar keeps saying what is wrong, and a notice that clears and comes back
// shows again. On a phone a new notice lifts a low sheet so it is seen.
export function Banners() {
  const app = useApp();
  const chrome = useChrome();
  const [hidden, setHidden] = useState(() => new Set());
  const { safety } = app;
  const file = safety.file;
  const items = [];
  // Resumes arrived from the old address with no sign of who sent them: ask before adding.
  const [asked, setAsked] = useState(false);
  const ask = asked ? null : pendingMove();
  const hide = (key) => setHidden((set) => new Set(set).add(key));

  if (ask) {
    const many = ask.resumes === 1 ? "1 resume" : `${ask.resumes} resumes`;
    // move.js is already loaded: only its takeMove leaves a move waiting.
    const answer = async (yes) => {
      setAsked(true);
      const { answerMove } = await import("../move");
      answerMove(yes);
      if (yes) window.location.reload();
    };
    items.push(
      <Notice
        key="moved-ask"
        title={`Add ${many} from the old address?`}
        action={
          <div className="notice-actions">
            <Button variant="solid" onClick={() => answer(true)}>
              Add them
            </Button>
            <Button variant="line" onClick={() => answer(false)}>
              No thanks
            </Button>
          </div>
        }
      >
        Your browser did not say where they came from, so nothing was added yet. They are added as new resumes and never replace one.
      </Notice>
    );
  }
  if (safety.blocked) {
    items.push(
      <Notice
        key="blocked"
        tone="warn"
        title="Your browser is not keeping anything"
        onClose={() => hide("blocked")}
        action={
          <Button variant="line" onClick={safety.backupNow}>
            Save a backup now
          </Button>
        }
      >
        What you write stays only while this tab is open. Save a backup before you leave.
      </Notice>
    );
  }
  for (const stale of safety.stale) {
    items.push(
      <Notice
        key={stale.what}
        tone="warn"
        title={stale.text}
        action={
          <div className="notice-actions">
            <Button variant="solid" onClick={stale.lock.loadNewer}>
              Load the newer one
            </Button>
            <Button variant="line" onClick={stale.lock.keepMine}>
              Keep mine
            </Button>
          </div>
        }
      />
    );
  }
  if (app.saveState === "failed") {
    items.push(
      <Notice
        key="full"
        tone="error"
        title="This device has no room left to save your work"
        onClose={() => hide("full")}
        action={
          <Button variant="line" onClick={safety.backupNow}>
            Save a backup now
          </Button>
        }
      >
        Free some space, or save a backup so nothing is lost.
      </Notice>
    );
  }
  if (file.status === "needs-permission") {
    items.push(
      <Notice
        key="file-allow"
        title={`Keep saving to ${file.name}?`}
        onClose={() => hide("file-allow")}
        action={
          <div className="notice-actions">
            <Button variant="solid" onClick={file.allow}>
              Allow
            </Button>
            <Button variant="line" onClick={file.stop}>
              Stop saving to a file
            </Button>
          </div>
        }
      >
        Your browser asks again each time you come back.
      </Notice>
    );
  }
  if (file.status === "failed") {
    items.push(
      <Notice
        key="file-failed"
        tone="error"
        title={`Could not save to ${file.name || "the file"}`}
        onClose={() => hide("file-failed")}
        action={
          <div className="notice-actions">
            <Button variant="solid" onClick={file.retry}>
              Try again
            </Button>
            <Button variant="line" onClick={file.choose}>
              Choose another file
            </Button>
          </div>
        }
      >
        {file.error ? `${file.error[0].toUpperCase()}${file.error.slice(1)}. ` : ""}Your resume is still saved on this device.
      </Notice>
    );
  }

  // An old resume brought in only part way: the saved progress is still here, so say how to pick it up.
  if (app.view !== "import" && loadDraft(app.id)) {
    items.push(
      <Notice
        key="import-draft"
        title="You were part way through bringing in an old resume"
        onClose={() => hide("import-draft")}
        action={
          <Button variant="solid" onClick={() => app.go("import")}>
            Pick up where you left off
          </Button>
        }
      >
        What you checked is already on the page. The rest is kept on this device.
      </Notice>
    );
  }

  // A notice that is gone is forgotten, so it shows again if it comes back.
  const present = items.map((item) => item.key).join("|");
  useEffect(() => {
    setHidden((set) => {
      const keep = new Set([...set].filter((key) => present.split("|").includes(key)));
      return keep.size === set.size ? set : keep;
    });
  }, [present]);

  const shown = items.filter((item) => !hidden.has(item.key));
  const shownKeys = shown.map((item) => item.key).join("|");
  const seen = useRef("");
  const lift = useRef(chrome.raiseSheet);
  lift.current = chrome.raiseSheet;
  useEffect(() => {
    const fresh = shownKeys.split("|").filter(Boolean).some((key) => !seen.current.split("|").includes(key));
    seen.current = shownKeys;
    if (fresh) lift.current?.();
  }, [shownKeys]);

  if (!shown.length) return null;
  return (
    <div className="banners" role="region" aria-label="Notices">
      {shown.map((item) => (
        <div className="banner" key={item.key}>
          {item}
        </div>
      ))}
    </div>
  );
}
