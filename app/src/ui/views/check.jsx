import { useEffect, useState } from "react";
import { useApp } from "../context";
import { Icon } from "../icons";
import { Button, Notice, TextButton } from "../controls";
import AskAi from "../write/AskAi";
import ViewFrame from "../ViewFrame";
import FitNote from "../finish/FitNote";
import { useCheck } from "../finish/useCheck";
import { showWhere } from "../finish/where";
import { countWords } from "../finish/useFit";
import { fontsReady } from "../finish/fonts";
import "../finish/check.css";

export const NOTHING_TO_SAVE = "There is nothing on your page yet. Add your name and one job or school, then save.";

// "Two things to fix first", "A few questions first", "Ready to save".
function headline(faults, hints, empty) {
  if (empty) return "Nothing to save yet";
  if (faults) return `${countWords(faults)} ${faults === 1 ? "thing" : "things"} to fix first`;
  if (hints) return "Ready to save. A few questions first?";
  return "Ready to save";
}

function Item({ number, mark, item, action, onAction, onPut }) {
  return (
    <li className="check-item" data-rule={item.rule} data-kind={mark ? "hint" : "fault"}>
      <span className="check-mark" aria-hidden="true">
        {mark ?? number}
      </span>
      <div className="check-body">
        <b>{item.title}</b>
        <p>{item.detail}</p>
        {onPut && (
          <button type="button" className="check-put" onClick={onPut}>
            Not now
          </button>
        )}
      </div>
      <button type="button" className="text-btn check-go" onClick={onAction} aria-label={`${action}: ${item.title}`}>
        {action}
      </button>
    </li>
  );
}

// The final look before saving: real faults first, then wording questions, then what is fine.
// Saving is never held back: the button is there whatever the list says.
export default function View() {
  const app = useApp();
  const result = useCheck(app);
  const { faults, hints, fine, page } = result;
  const [saving, setSaving] = useState(false);
  // Pressing Save as PDF on an empty page: the note at the top says why, where the eye already is.
  const [tried, setTried] = useState(false);

  // The last note the list can make: the page itself, read as text.
  // An empty page has nothing to be good about, so there is no list of ticks for it.
  const lines = app.empty ? [] : [...fine];
  if (!app.empty && page.ok === true) lines.push("The text on your page can be read as text");

  const save = async () => {
    if (saving) return;
    // The button stays at full strength so it can say why it will not print a blank sheet.
    if (app.empty) {
      setTried(true);
      return;
    }
    setSaving(true);
    try {
      await fontsReady();
      await app.print();
    } finally {
      setSaving(false);
      app.go("saved");
    }
  };

  // The page is the thing being checked: show it from the top.
  useEffect(() => {
    document.querySelector(".stage")?.scrollTo?.({ top: 0 });
  }, []);

  return (
    <ViewFrame title={headline(faults.length, hints.length, app.empty)} dock={false} sheet="half" className="check-view" note={app.empty ? "No page to count yet" : <FitNote />} next={{ label: "Save as PDF", icon: "save", onClick: save }}>
      {app.empty && (
        <Notice
          tone={tried ? "warn" : "info"}
          live={tried}
          title={tried ? "Add something before you save" : "Your page is empty"}
          action={<Button variant="line" onClick={() => app.go("write")}>Start writing</Button>}
        >
          {tried ? NOTHING_TO_SAVE : "Add your name and one job or school first. The checks and the PDF need something on the page."}
        </Notice>
      )}
      {!app.empty && faults.length > 0 && (
        <ol className="check-list" aria-label="Things to fix">
          {faults.map((f, i) => (
            <Item key={f.id} number={i + 1} item={f} action="Fix" onAction={() => showWhere(app, f.where)} />
          ))}
        </ol>
      )}
      {page.ok === false && (
        <Notice tone="warn" title="Some of your words are missing from the page">
          {`The page does not show: ${page.missing.map((m) => `“${m.length > 40 ? `${m.slice(0, 39)}…` : m}”`).join(", ")}. A section may be hidden, or the text may be cut off.`}
        </Notice>
      )}
      {!app.empty && hints.length > 0 && (
        <>
          <h2 className="sub check-sub">Could be stronger</h2>
          <ul className="check-list" aria-label="Questions about your wording">
            {hints.map((h) => (
              <Item key={h.id} mark="?" item={h} action="Show" onAction={() => showWhere(app, h.where)} onPut={() => result.dismiss(h.id)} />
            ))}
          </ul>
        </>
      )}
      {result.away > 0 && (
        <TextButton className="check-restore" onClick={result.restore}>
          {`Show the ${result.away} you put away`}
        </TextButton>
      )}
      {!app.empty && <p className="check-print-hint">In the print window, choose Save as PDF and turn off Headers and footers, so the date and address stay off your pages.</p>}
      {!app.empty && <AskAi kind="resume" data={app.resume} />}
      {lines.length > 0 && (
        <>
          <h2 className="sub check-sub">Good to go</h2>
          <ul className="check-fine" aria-label="What is fine">
            {lines.map((line) => (
              <li key={line}>
                <Icon name="check" size={18} />
                {line}
              </li>
            ))}
          </ul>
        </>
      )}
    </ViewFrame>
  );
}
