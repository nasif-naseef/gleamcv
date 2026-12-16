import { useRef } from "react";
import { useApp } from "../context";
import { Button, Notice } from "../controls";
import ViewFrame from "../ViewFrame";
import "../finish/connect.css";

const shown = (v) => (typeof v === "string" ? (v.length > 240 ? `${v.slice(0, 240)}…` : v) : null);

// What an AI changed, one change at a time. Each is marked on the page (the writing screens tag the
// entries it touched); here you keep or undo it. Nothing goes until you decide.
export default function View() {
  const app = useApp();
  const { panel } = app.review;
  const { changes } = panel;
  const box = useRef(null);
  const count = changes.length === 1 ? "1 change to review" : `${changes.length} changes to review`;

  // After a row goes, focus lands on the next row's first button, or on the heading.
  const act = (fn, change, at) => {
    fn(change);
    requestAnimationFrame(() => {
      const rows = box.current?.querySelectorAll(".review-item");
      (rows?.length ? rows[Math.min(at, rows.length - 1)].querySelector("button") : document.querySelector("[data-panel-heading]"))?.focus();
    });
  };

  return (
    <ViewFrame title="Changes to review" lede={changes.length ? "Your AI changed this resume. Undo puts back the earlier text for that one change." : undefined} dock={false} sheet="full" className="review-view" next={{ label: "Back to my resume", onClick: () => app.go("write") }}>
      {changes.length === 0 ? (
        <Notice tone="info">Nothing to review. Changes your AI makes will be listed here.</Notice>
      ) : (
        <section aria-label={count} ref={box}>
          <p className="connect-text" role="status">
            {count}
          </p>
          <div className="connect-actions">
            <Button variant="solid" icon="check" onClick={panel.onKeepAll}>
              Keep all
            </Button>
            <Button variant="line" onClick={panel.onUndoAll}>
              Undo all
            </Button>
          </div>
          <ul className="review-list" aria-label="Changes">
            {changes.map((c, i) => (
              <li className="review-item" key={c.key} data-kind={c.kind}>
                <button type="button" className="review-label" onClick={() => panel.onShow(c)}>
                  {c.text}
                </button>
                {shown(c.before) !== null && c.before !== "" && <p className="review-was">Was: {shown(c.before)}</p>}
                {shown(c.after) !== null && c.after !== "" && <p className="review-was">Now: {shown(c.after)}</p>}
                <div className="review-buttons">
                  <Button variant="line" aria-label={`Undo: ${c.text}`} onClick={() => act(panel.onUndo, c, i)}>
                    Undo
                  </Button>
                  <Button variant="line" icon="check" aria-label={`Keep: ${c.text}`} onClick={() => act(panel.onKeep, c, i)}>
                    Keep
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </ViewFrame>
  );
}
