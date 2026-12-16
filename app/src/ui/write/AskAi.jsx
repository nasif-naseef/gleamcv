import { useState } from "react";
import { useApp } from "../context";
import { Notice, TextButton } from "../controls";
import { copyText } from "../clipboard";
import { LIVE_ASK, PROMPTS } from "./askAi";

// "Ask your AI about this", next to a part that is hard to write. Copies a ready prompt that holds only
// that part's text, and says so. With a live session on, the AI can already see the resume, so it says
// what to ask instead. If copying is not allowed the text is shown to copy by hand.
//   <AskAi kind="summary" data={resume.info} />          kind: "summary" or "experience"
export default function AskAi({ kind, data }) {
  const app = useApp();
  const [state, setState] = useState(null); // null, "copied" or the text to copy by hand
  const live = app.live?.status === "live";

  const ask = async () => {
    const text = PROMPTS[kind](data, app.resume.mode);
    setState((await copyText(text)) ? "copied" : text);
  };

  return (
    <div className="ask-ai">
      {live ? (
        <Notice title="Your AI is connected">
          It can already see this resume. Ask it: "{LIVE_ASK[kind]}"
        </Notice>
      ) : (
        <>
          <TextButton icon="spark" onClick={ask}>
            Ask your AI about this
          </TextButton>
          {state === "copied" && (
            <p className="ask-note" role="status">
              Copied. Paste it into your AI. It holds only this part, and tells your AI to use only the facts you give it.
            </p>
          )}
          {state && state !== "copied" && (
            <Notice title="Copy this and paste it into your AI" live>
              It holds only this part, and tells your AI to use only the facts you give it.
              <textarea className="input prompt-text" readOnly rows={6} value={state} aria-label="The prompt for your AI" onFocus={(e) => e.target.select()} />
            </Notice>
          )}
        </>
      )}
    </div>
  );
}
