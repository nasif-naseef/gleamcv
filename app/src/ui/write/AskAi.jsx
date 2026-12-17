import { Suspense, lazy, useState } from "react";
import { useApp } from "../context";
import { Button, Notice, TextButton } from "../controls";
import { copyText } from "../clipboard";
import { timeOfDay } from "../time";
import { extraFor, messageFor, promptFor, requestFor } from "./askAi";

// Loaded when someone first asks, so the editor does not carry it.
const OpenIn = lazy(() => import("./OpenIn"));

// "Ask your AI about this", next to a part that is hard to write.
// - With a live session on, it tells the session what the person is asking about and copies a short
//   message to paste; the AI opens the resume itself and its changes come back to review.
// - Without one, it offers the two ways there are: a prompt that holds only this part's text, or
//   connecting the AI. Where the server has no sessions it copies the prompt at once.
// Either way it then offers links that open the person's AI with the text (OpenIn.jsx).
// If copying is not allowed the text is shown to copy by hand.
//   <AskAi kind="summary" data={resume.info} />          kind: one of ASK_KINDS (askAi.js)
export default function AskAi({ kind, data, label = "Ask your AI about this" }) {
  const app = useApp();
  const [step, setStep] = useState(null); // null | "choose" | "copied" | { text } to copy by hand
  const [sent, setSent] = useState(""); // the text last copied, for the links that open an AI
  const [askedAt, setAskedAt] = useState(0);
  const live = app.live?.status === "live";

  const copy = async (text) => {
    setSent(text);
    setStep((await copyText(text)) ? "copied" : { text });
  };
  const copyPrompt = () => copy(promptFor(kind, data, app.resume.mode));
  const ask = () => {
    if (live) {
      const request = requestFor(kind, data);
      app.live.ask(request);
      setAskedAt(Date.now());
      return copy(messageFor(request, app.live.id, extraFor(kind, data)));
    }
    if (!app.liveAvailable) return copyPrompt();
    return setStep(step === "choose" ? null : "choose");
  };
  const whole = kind === "resume" || kind === "tailor";
  const held = `It holds ${whole ? "this resume without your contacts" : "only this part"}, and tells your AI to use only the facts you give it.`;
  const heard = live && askedAt && app.live.agent > askedAt ? app.live.agent : 0;

  return (
    <div className="ask-ai">
      <TextButton icon="spark" onClick={ask} aria-expanded={!live && app.liveAvailable ? step === "choose" : undefined}>
        {label}
      </TextButton>
      {step === "choose" && !live && (
        <div className="ask-ways" role="group" aria-label="Ways to ask your AI">
          <div className="ask-way">
            <Button variant="line" icon="spark" onClick={() => app.go("connect", { ask: { ...requestFor(kind, data), extra: extraFor(kind, data) } })}>
              Connect your AI
            </Button>
            <p className="ask-note">It opens this resume itself and writes here. You keep or undo each change.</p>
          </div>
          <div className="ask-way">
            <Button variant="line" icon="copy" onClick={copyPrompt}>
              Copy a prompt
            </Button>
            <p className="ask-note">Works in any AI chat, with no setup. You bring its answer back yourself.</p>
          </div>
        </div>
      )}
      {step === "copied" && (
        <p className="ask-note" role="status">
          {!live
            ? `Copied. Paste it into your AI. ${held}`
            : heard
              ? `Your AI opened this resume at ${timeOfDay(heard)}. Answer its questions there; what it writes shows up here for you to keep or undo.`
              : "Copied. Paste it into the AI chat you connected. It opens this resume itself, and what it writes shows up here for you to keep or undo."}
        </p>
      )}
      {(step === "copied" || step?.text) && !heard && (
        <Suspense fallback={null}>
          <OpenIn text={sent} connected={live} />
        </Suspense>
      )}
      {step?.text && (
        <Notice title="Copy this and paste it into your AI" live>
          {live ? "It opens this resume itself with the session code." : held}
          <textarea className="input prompt-text" readOnly rows={6} value={step.text} aria-label="The message for your AI" onFocus={(e) => e.target.select()} />
        </Notice>
      )}
    </div>
  );
}
