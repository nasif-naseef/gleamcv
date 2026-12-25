import { useEffect, useMemo, useRef } from "react";
import { ownSteps, stepLabel } from "../../resume/changelogUndo";
import { revertAll, revertChange } from "../../resume/revert";
import { useApp } from "../context";
import { Button, Notice } from "../controls";
import ViewFrame from "../ViewFrame";
import "../finish/connect.css";

const OWN_SHOWN = 10;
const shown = (v) => (typeof v === "string" ? (v.length > 240 ? `${v.slice(0, 240)}…` : v) : null);

// What an AI changed, one change at a time. Each is marked on the page (the writing screens tag the
// entries it touched); here you keep or undo it. Nothing goes until you decide.
// Under it, the person's own changes (from the change log, which a reload keeps), with Undo too.
export default function View() {
  const app = useApp();
  const { panel } = app.review;
  const { changes, steps, loadSteps } = panel;
  // The person's changes from before a reload, too.
  useEffect(loadSteps, [loadSteps]);
  const own = useMemo(() => ownSteps(steps).map((step) => ({ step, text: stepLabel(step), change: step.changes[0] })), [steps]);
  const onUndo = (c) => panel.revert(revertChange(app.resume, c), "Change undone");
  const onUndoAll = () => panel.revert(revertAll(app.resume, changes), "Changes undone");
  const onUndoOwn = (item) => panel.onUndoStep(item.step);
  const box = useRef(null);
  const mine = useRef(null);
  const count = changes.length === 1 ? "1 change to review" : `${changes.length} changes to review`;

  // After a row goes, focus lands on the next row's first button, or on the heading.
  const act = async (fn, change, at, list = box) => {
    if ((await fn(change)) === false) app.toast("That was changed again since, so there is nothing to undo.");
    requestAnimationFrame(() => {
      const rows = list.current?.querySelectorAll(".review-item");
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
            <Button variant="line" onClick={onUndoAll}>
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
                  <Button variant="line" aria-label={`Undo: ${c.text}`} onClick={() => act(onUndo, c, i)}>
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
      {own.length > 0 && (
        <section aria-labelledby="own-changes" ref={mine}>
          <h2 className="sub" id="own-changes">
            Your changes
          </h2>
          <p className="connect-text">Newest first, kept when the page reloads. Undo takes back that one change.</p>
          <ul className="review-list" aria-label="Your changes">
            {own.slice(0, OWN_SHOWN).map((item, i) => (
              <li className="review-item" key={item.step.id}>
                <button type="button" className="review-label" onClick={() => panel.onShow(item.change)}>
                  {item.text}
                </button>
                {item.step.changes.length === 1 && shown(item.change.before) !== null && item.change.before !== "" && (
                  <p className="review-was">Was: {shown(item.change.before)}</p>
                )}
                <div className="review-buttons">
                  <Button variant="line" aria-label={`Undo your change: ${item.text}`} onClick={() => act(onUndoOwn, item, i, mine)}>
                    Undo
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
