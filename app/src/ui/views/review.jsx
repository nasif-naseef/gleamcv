import { useLayoutEffect, useRef } from "react";
import { revertAll, revertChange } from "../../resume/revert";
import { useApp } from "../context";
import { Button } from "../controls";
import OwnChanges, { shown, useOwnChanges } from "../finish/OwnChanges";
import ViewFrame from "../ViewFrame";
import "../finish/connect.css";

const OWN_SHOWN = 10;

// What an AI changed, one change at a time. Each is marked on the page (the writing screens tag the
// entries it touched); here you keep or undo it. Nothing goes until you decide.
// Under it, the person's own changes (from the change log, which a reload keeps), with Undo too.
// With nothing (or nothing left) to review, this screen gives way to Your changes (views/changes.jsx).
export default function View() {
  const app = useApp();
  const { panel } = app.review;
  const { changes } = panel;
  // The person's changes from before a reload, too.
  const own = useOwnChanges();
  const onUndo = (c) => panel.revert(revertChange(app.resume, c), "Change undone");
  const onUndoAll = () => panel.revert(revertAll(app.resume, changes), "Changes undone");
  const box = useRef(null);
  const none = changes.length === 0;
  // Nothing to review: the same place, as Your changes (in place of this screen in the history, focus on its heading).
  useLayoutEffect(() => {
    if (none) app.go("changes", {}, { replace: true });
    // Only when the review empties.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [none]);
  const count = changes.length === 1 ? "1 change to review" : `${changes.length} changes to review`;

  // After a row goes, focus lands on the next row's first button, or on the heading.
  const act = async (fn, change, at) => {
    await fn(change);
    requestAnimationFrame(() => {
      const rows = box.current?.querySelectorAll(".review-item");
      (rows?.length ? rows[Math.min(at, rows.length - 1)].querySelector("button") : document.querySelector("[data-panel-heading]"))?.focus();
    });
  };

  if (none) return null;
  return (
    <ViewFrame title="Changes to review" lede="Your AI changed this resume. Undo puts back the earlier text for that one change." dock={false} sheet="full" className="review-view" next={{ label: "Back to my resume", onClick: () => app.go("write") }}>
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
      {own.length > 0 && (
        <section aria-labelledby="own-changes">
          <h2 className="sub" id="own-changes">
            Your changes
          </h2>
          <p className="connect-text">Newest first, kept when the page reloads. Undo takes back that one change.</p>
          <OwnChanges items={own} limit={OWN_SHOWN} />
        </section>
      )}
    </ViewFrame>
  );
}
