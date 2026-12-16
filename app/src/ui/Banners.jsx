import { useApp } from "./context";
import { Button, Notice } from "./controls";

// Things that need saying and cannot wait: storage blocked, another tab saved
// a newer copy, the file the resume saves to needs a nudge, the device is
// full. Each says what happened, what is safe, and what to press.
export function Banners() {
  const app = useApp();
  const { safety } = app;
  const file = safety.file;
  const items = [];

  if (safety.blocked) {
    items.push(
      <Notice
        key="blocked"
        tone="warn"
        title="Your browser is not keeping anything"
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
  if (!items.length) return null;
  return (
    <div className="banners" role="region" aria-label="Notices">
      {items.map((item) => (
        <div className="banner glass" key={item.key}>
          {item}
        </div>
      ))}
    </div>
  );
}
