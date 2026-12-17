import { useEffect, useState } from "react";
import { useApp } from "../context";
import { Button, Notice, Subheading } from "../controls";
import { copyText } from "../clipboard";
import { timeOfDay } from "../time";
import { messageFor, requestFor } from "../write/askAi";
import "../write/write.css";
import ViewFrame from "../ViewFrame";
import "../finish/connect.css";

// The steps were checked against each company's help page on 16 December 2026. Their screens change,
// so each step names the setting to look for.
export const STEPS_CHECKED = "16 December 2026";
const APPS = [
  {
    id: "claude",
    title: "Claude (website or desktop app)",
    steps: ["Open Customize, then Connectors.", "Click + Add, then Add custom connector.", "Paste the address, choose No sign-in, and click Add.", "In a chat, open the + menu, choose Connectors and switch GleamCV on."],
  },
  {
    id: "chatgpt",
    title: "ChatGPT (website)",
    steps: [
      "Open Plugins, click +, and choose to add a custom MCP server.",
      "Name it GleamCV, paste the address under Connection, and choose no authentication if it asks.",
      "Accept the warning and create it.",
      "Not there? Your plan may not allow it. It is listed for Business, Enterprise and Edu; turning on developer mode in Settings is the other way in.",
    ],
  },
];

function Copy({ text, label, variant = "line" }) {
  const [done, setDone] = useState(false);
  useEffect(() => setDone(false), [text]);
  return (
    <Button variant={variant} icon={done ? "check" : "copy"} onClick={async () => setDone(await copyText(text))}>
      {done ? "Copied" : label}
    </Button>
  );
}

// "live" says the session is running, not that an AI has come: only the server's word on that counts.
function stateLine(live, idle) {
  if (live.status === "unstopped")
    return `The session could not be stopped, so the code may still work. Check your connection and press Stop again. Otherwise it ends by itself within ${idle} minutes of closing this page.`;
  if (live.status === "unreachable") return "Cannot reach the session right now. Reload this page to try again.";
  if (live.status === "stopping") return "Stopping…";
  if (live.status !== "live") return "Connecting…";
  if (!live.agent) return "Ready. Waiting for your AI to open this resume.";
  return `Your AI is connected. It last ${live.did === "edit" ? "changed" : "opened"} this resume at ${timeOfDay(live.agent)}.`;
}

// Connect your AI: start a session, add GleamCV to the AI (once, the same address for everyone), and
// paste a message that holds the session's code. What is stored and for how long, and a stop button.
// params.ask: what the person was asking about when they came here from "Ask your AI about this".
export default function View() {
  const app = useApp();
  const { live, review } = app;
  const idle = live.idleMinutes ?? 30;
  const hours = live.maxHours ?? 12;
  const running = live.mcp && !["off", "ended"].includes(live.status);
  const address = running ? live.mcp.replace(/\/s\/[^/]+$/, "") : "";
  const given = app.params?.ask;
  const request = given?.about && given?.want ? given : requestFor("resume");
  const { ask, status } = live;
  // Told once the session is up, so an AI that is already connected knows too.
  useEffect(() => {
    if (status === "live" && given?.about) ask({ part: given.part, about: given.about, want: given.want });
  }, [status, given, ask]);

  return (
    <ViewFrame
      title="Connect your AI"
      lede="Let an AI chat read and edit this resume while it is open here. Each change is marked on the page, and you keep or undo it."
      dock={false}
      sheet="full"
      className="connect-view"
      next={{ label: "Back to my resume", onClick: () => app.go("write") }}
    >
      {!app.liveAvailable && (
        <Notice tone="info" title="Not on this copy">
          Live sessions need GleamCV's server, so they are not on this copy of the app. Open the app at its own address to use them.
        </Notice>
      )}

      {app.liveAvailable && !running && (
        <>
          {live.status === "ended" && <p className="connect-text">The last session ended. Start a new one to carry on.</p>}
          {live.status === "error" && (
            <Notice tone="error" live>
              {live.error}
            </Notice>
          )}
          <p className="connect-text">You need an AI that can use connectors, such as Claude or ChatGPT. There is no GleamCV account and nothing to sign in to: each session gets its own secret code.</p>
          <div className="connect-actions">
            <Button variant="solid" icon="spark" onClick={live.start} disabled={live.status === "starting"}>
              {live.status === "starting" ? "Starting…" : "Start a session"}
            </Button>
          </div>
        </>
      )}

      {running && (
        <>
          <p className="connect-state" role="status" data-state={live.status} data-agent={Boolean(live.agent) || undefined}>
            <i aria-hidden="true" />
            {stateLine(live, idle)}
          </p>
          {review.count > 0 && (
            <Notice tone="info" action={<Button variant="line" onClick={() => app.go("review")}>Review them</Button>}>
              {review.count === 1 ? "1 change is waiting for you." : `${review.count} changes are waiting for you.`}
            </Notice>
          )}

          <Subheading>Add GleamCV to your AI</Subheading>
          <p className="connect-text">You do this once. Next time, go straight to the message below.</p>
          <label className="visually-hidden" htmlFor="connect-address">
            GleamCV's address
          </label>
          <div className="connect-copy">
            <input id="connect-address" className="input share-link" readOnly value={address} dir="ltr" onFocus={(e) => e.target.select()} />
            <Copy text={address} label="Copy address" />
          </div>
          {APPS.map(({ id, title, steps }) => (
            <details key={id} className="connect-app">
              <summary>{title}</summary>
              <ol className="connect-steps">
                {steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </details>
          ))}
          <details className="connect-app">
            <summary>Claude Code</summary>
            <p className="connect-text">Run this in a terminal.</p>
            <pre className="connect-command" tabIndex={0}>{`claude mcp add --transport http gleamcv ${address}`}</pre>
            <Copy text={`claude mcp add --transport http gleamcv ${address}`} label="Copy command" />
          </details>

          <Subheading>Paste this message in a chat</Subheading>
          <textarea className="input prompt-text" readOnly rows={7} value={messageFor(request, live.id, given?.extra)} aria-label="The message for your AI" onFocus={(e) => e.target.select()} />
          <div className="connect-actions">
            <Copy variant="solid" text={messageFor(request, live.id, given?.extra)} label="Copy message" />
          </div>
          <p className="connect-text">Then ask for anything: a summary, one job, a letter. "Ask your AI about this" beside each part writes the message for you.</p>
        </>
      )}

      <Subheading>What is stored, and for how long</Subheading>
      <p className="connect-text">
        While a session runs, a copy of the resume is kept on GleamCV's server so the AI can reach it. It is deleted when you press Stop, {idle} minutes after you close this page, or after {hours} hours. Anyone who has the session code can read and edit the resume until then, so paste it only into your own AI chat.
      </p>
      {running && (
        <div className="connect-actions">
          <Button variant="danger" icon="x" onClick={live.end} disabled={live.status === "stopping"}>
            Stop the session
          </Button>
        </div>
      )}
      {running && <p className="connect-text">Steps checked against each app's help page on {STEPS_CHECKED}.</p>}
    </ViewFrame>
  );
}
