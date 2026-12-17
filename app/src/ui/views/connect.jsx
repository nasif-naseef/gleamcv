import { useState } from "react";
import { useApp } from "../context";
import { Button, Notice, Subheading } from "../controls";
import ViewFrame from "../ViewFrame";
import "../finish/connect.css";

// The steps were checked against each company's help page on 16 December 2026. Their screens change,
// so each step names the setting to look for.
export const STEPS_CHECKED = "16 December 2026";
const STEPS = {
  claude: {
    title: "Claude (claude.ai or the desktop app)",
    steps: ["Open Customize, then Connectors (claude.ai/customize/connectors).", "Click + Add, then Add custom connector.", "Paste the address, choose No sign-in, and click Add. Then, in a chat, open the + menu, choose Connectors and switch this one on."],
  },
  chatgpt: {
    title: "ChatGPT (on the web)",
    steps: ["Open Plugins, click +, and choose to add a custom MCP server.", "Give it a name, paste the address under Connection, and choose no authentication if it asks.", "Accept the warning and create it. If you do not see this, your plan may not allow it: it is listed for Business and Enterprise or Edu, and turning on developer mode in Settings is the other way in."],
  },
};

function Copy({ text, label }) {
  const [done, setDone] = useState(false);
  return (
    <Button variant="line" icon={done ? "check" : "copy"} onClick={() => navigator.clipboard?.writeText(text).then(() => setDone(true), () => {})}>
      {done ? "Copied" : label}
    </Button>
  );
}

const STATE = {
  live: "Connected. Changes your AI makes appear on the page for you to review.",
  starting: "Connecting…",
  stopping: "Stopping…",
  unreachable: "Cannot reach the session right now. Reload this page to try again.",
};

// Connect your AI: start a live session, the address to paste, three steps for each app, what is
// stored and for how long, the state, and a stop button.
export default function View() {
  const app = useApp();
  const { live, review } = app;
  const idle = live.idleMinutes ?? 30;
  const hours = live.maxHours ?? 12;
  const running = live.mcp && !["off", "ended"].includes(live.status);
  const command = live.mcp ? `claude mcp add --transport http gleamcv ${live.mcp}` : "";

  return (
    <ViewFrame title="Connect your AI" lede="Let an AI chat read and edit this resume while it is open here. Each change it makes is marked on the page, and you keep or undo it." dock={false} sheet="full" className="connect-view" next={{ label: "Back to my resume", onClick: () => app.go("write") }}>
      {!app.liveAvailable && (
        <Notice tone="info" title="Not on this copy">
          Live sessions need GleamCV's server, so they are not on this copy of the app. Open the app at its own address to use them.
        </Notice>
      )}
      <Notice tone="warn" title="What is stored, and for how long">
        While connected, a copy of the resume is kept on GleamCV's server so the AI can reach it. It is deleted when you press Stop, {idle} minutes after you close this page, or after {hours} hours. Anyone who has the address can read and edit the resume until then, so keep it to yourself.
      </Notice>

      {app.liveAvailable && !running && (
        <>
          {live.status === "ended" && <p className="connect-text">The last session ended. Start a new one for a new address.</p>}
          {live.status === "error" && (
            <Notice tone="error" live>
              {live.error}
            </Notice>
          )}
          <div className="connect-actions">
            <Button variant="solid" icon="spark" onClick={live.start} disabled={live.status === "starting"}>
              {live.status === "starting" ? "Starting…" : "Start a session"}
            </Button>
          </div>
        </>
      )}

      {running && (
        <>
          <label className="field-label" htmlFor="connect-address">
            Your personal address
          </label>
          <input id="connect-address" className="input share-link" readOnly value={live.mcp} dir="ltr" onFocus={(e) => e.target.select()} />
          <p className="connect-text" role="status" data-state={live.status}>
            {live.status === "unstopped"
              ? `The session could not be stopped, so the address may still work. Check your connection and press Stop again. Otherwise it ends by itself within ${idle} minutes of closing this page.`
              : (STATE[live.status] ?? "Reconnecting…")}
          </p>
          <div className="connect-actions">
            <Copy text={live.mcp} label="Copy address" />
            <Button variant="danger" icon="x" onClick={live.end} disabled={live.status === "stopping"}>
              Stop the session
            </Button>
          </div>
          {review.count > 0 && (
            <Notice tone="info" action={<Button variant="line" onClick={() => app.go("review")}>Review them</Button>}>
              {review.count === 1 ? "1 change is waiting for you." : `${review.count} changes are waiting for you.`}
            </Notice>
          )}

          {Object.entries(STEPS).map(([key, { title, steps }]) => (
            <section key={key} aria-labelledby={`connect-${key}`}>
              <Subheading>
                <span id={`connect-${key}`}>{title}</span>
              </Subheading>
              <ol className="connect-steps">
                {steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </section>
          ))}
          <Subheading>Claude Code</Subheading>
          <ol className="connect-steps">
            <li>Run this in a terminal.</li>
          </ol>
          <pre className="connect-command" tabIndex={0}>{command}</pre>
          <Copy text={command} label="Copy command" />
          <p className="connect-text">Then ask it, for example: "Read my resume and tighten the summary."</p>
          <p className="connect-text">Steps checked against each app's help page on {STEPS_CHECKED}.</p>
        </>
      )}
    </ViewFrame>
  );
}
