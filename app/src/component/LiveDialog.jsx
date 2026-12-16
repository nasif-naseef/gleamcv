import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./icons";

// Where to paste the personal address, per app. Kept short: the app's own
// screens change, and each line names the setting to look for.
const STEPS = [
  ["Claude (claude.ai or the desktop app)", "Customize > Connectors > Add custom connector: paste the address, no sign-in. Then turn it on in a chat from the + menu's Connectors."],
  ["ChatGPT", "With developer mode on: Plugins > + > Add custom MCP server: paste the address, no authentication."],
  ["Claude Code", "Run the command below in a terminal."],
  ["Cursor", "Cursor Settings > MCP > New MCP server: add it with the address as its url."],
];

const CopyButton = ({ text, label }) => {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-secondary"
      onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {})}
    >
      <Icon name={copied ? "check" : "copy"} />
      {copied ? "Copied" : label}
    </button>
  );
};

// "Connect your AI": start a live session and hand out its personal MCP address.
function LiveDialog({ live, onClose }) {
  const id = useId();
  const dialogRef = useRef(null);
  useEffect(() => {
    const d = dialogRef.current;
    if (d?.showModal && !d.open) d.showModal();
    else d?.setAttribute("open", "");
  }, []);
  const close = () => {
    dialogRef.current?.close?.();
    onClose();
  };
  const command = live.mcp ? `claude mcp add --transport http shortlist ${live.mcp}` : "";
  const idle = live.idleMinutes ?? 30;
  const hours = live.maxHours ?? 12;

  return (
    <dialog ref={dialogRef} className="share-dialog live-dialog" aria-labelledby={`${id}-title`} onCancel={(e) => (e.preventDefault(), close())}>
      <h2 id={`${id}-title`} className="group-title">
        Connect your AI
      </h2>
      <p className="arrange-note">
        Let an AI chat or agent read and edit this resume while it's open here. Each change it makes shows up on this page for you to keep or undo.
      </p>
      <p className="share-warning" role="note">
        <Icon name="alert" />
        <span>
          While connected, the resume is kept on Shortlist's server so the AI can reach it. It's deleted when you press End, {idle} minutes after you
          close this page, or after {hours} hours. Anyone with the address can read and edit the resume until then, so keep it to yourself.
        </span>
      </p>

      {(live.status === "off" || live.status === "ended" || live.status === "error") && (
        <>
          {live.status === "ended" && <p className="arrange-note">The last session ended. Start a new one for a new address.</p>}
          {live.status === "error" && (
            <p className="field-error" role="alert">
              {live.error}
            </p>
          )}
          <div className="resume-actions resume-actions-2">
            <button type="button" className="btn btn-primary" onClick={live.start}>
              <Icon name="plug" />
              Start a live session
            </button>
          </div>
        </>
      )}
      {live.status === "starting" && !live.mcp && <p className="arrange-note" aria-live="polite">Starting…</p>}

      {live.mcp && live.status !== "ended" && live.status !== "off" && (
        <>
          <label className="field-label" htmlFor={`${id}-address`}>
            Your personal connector address
          </label>
          <input id={`${id}-address`} className="input share-link" readOnly value={live.mcp} onFocus={(e) => e.target.select()} />
          <p className="arrange-note" aria-live="polite">
            {live.status === "live" && "Live: this page will show the AI's changes."}
            {live.status === "unreachable" && "Can't reach the session right now. Reload this page to try again."}
            {live.status !== "live" && live.status !== "unreachable" && "Reconnecting…"}
          </p>
          <div className="resume-actions resume-actions-2">
            <CopyButton text={live.mcp} label="Copy address" />
            <button type="button" className="btn btn-danger-ghost" onClick={live.end}>
              <Icon name="x" />
              End session
            </button>
          </div>
          <ol className="live-steps">
            {STEPS.map(([app, how]) => (
              <li key={app}>
                <strong>{app}:</strong> {how}
              </li>
            ))}
          </ol>
          <pre className="live-command">{command}</pre>
          <CopyButton text={command} label="Copy command" />
          <p className="arrange-note">Then ask it, for example: "Read my resume and tighten the summary."</p>
        </>
      )}
      <div className="share-close">
        <button type="button" className="btn btn-secondary" onClick={close}>
          Close
        </button>
      </div>
    </dialog>
  );
}

export default LiveDialog;
