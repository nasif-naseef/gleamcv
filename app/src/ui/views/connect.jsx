import { useEffect, useState } from "react";
import { useApp } from "../context";
import { Button, Notice, Subheading } from "../controls";
import { copyText } from "../clipboard";
import { timeOfDay } from "../time";
import { AGENTS, CHECKED, commands, editorLinks } from "../write/agents";
import { messageFor, requestFor } from "../write/askAi";
import OpenIn from "../write/OpenIn";
import "../write/write.css";
import ViewFrame from "../ViewFrame";
import "../finish/connect.css";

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
  const message = running ? messageFor(request, live.id, given?.extra) : "";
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
          <p className="connect-text">You need an AI that can use connectors, such as Claude, ChatGPT or Grok. There is no GleamCV account and nothing to sign in to: each session gets its own secret code.</p>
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
          {AGENTS.filter((a) => a.add).map(({ id, name, add, addLabel, filled, steps, note }) => (
            <details key={id} className="connect-app">
              <summary>{name}</summary>
              <a className="btn btn-line press" href={add(address)} target="_blank" rel="noopener noreferrer" onClick={filled ? undefined : () => copyText(address)}>
                {addLabel}
                <span className="visually-hidden"> (opens a new tab)</span>
              </a>
              {!filled && <p className="connect-text">This also copies the address, ready to paste.</p>}
              <ol className="connect-steps">
                {steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
              {note && <p className="connect-text">{note}</p>}
            </details>
          ))}
          <details className="connect-app">
            <summary>Cursor and VS Code</summary>
            <div className="connect-actions">
              {editorLinks(address).map(({ id, label, href }) => (
                <a key={id} className="btn btn-line press" href={href} target="_blank" rel="noopener noreferrer">
                  {label}
                  <span className="visually-hidden"> (opens a new tab)</span>
                </a>
              ))}
            </div>
            <p className="connect-text">Your editor opens, shows what it will add, and asks first.</p>
          </details>
          <details className="connect-app">
            <summary>Claude Code, Codex and Gemini CLI</summary>
            <p className="connect-text">Run the line for yours in a terminal.</p>
            {commands(address).map(({ id, name, command }) => (
              <div key={id} className="connect-cli">
                <b>{name}</b>
                <pre className="connect-command" tabIndex={0}>{command}</pre>
                <Copy text={command} label={`Copy for ${name}`} />
              </div>
            ))}
            <p className="connect-text">
              There is also a <a href="https://github.com/nasif-naseef/gleamcv#the-plugin" target="_blank" rel="noopener noreferrer">plugin for these<span className="visually-hidden"> (opens a new tab)</span></a>. It works on resume files on your computer and prints the PDF there.
            </p>
          </details>

          <Subheading>Send your AI this message</Subheading>
          <textarea className="input prompt-text" readOnly rows={7} value={message} aria-label="The message for your AI" onFocus={(e) => e.target.select()} />
          <div className="connect-actions">
            <Copy variant="solid" text={message} label="Copy message" />
          </div>
          <OpenIn text={message} connected />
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
      {running && <p className="connect-text">Steps checked against each app's help page on {CHECKED}. A message opened by a link also stays in this browser's history; the code in it stops working when the session ends.</p>}
    </ViewFrame>
  );
}
