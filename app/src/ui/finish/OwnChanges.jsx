import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { ownSteps, stepLabel } from "../../resume/changelogUndo";
import { useApp } from "../context";
import { Button } from "../controls";
import "./connect.css";

// A long value, cut to a line or two for the list.
export const shown = (v) => (typeof v === "string" ? (v.length > 240 ? `${v.slice(0, 240)}…` : v) : null);

// The person's own changes to the open resume, newest first, from the change log (a reload keeps it).
// Asks for the saved log once the list is on screen.
export function useOwnChanges() {
  const { panel } = useApp().review;
  const { steps, loadSteps } = panel;
  useEffect(loadSteps, [loadSteps]);
  return useMemo(() => ownSteps(steps).map((step) => ({ step, text: stepLabel(step), change: step.changes[0] })), [steps]);
}

// The list of the person's own changes, each with Undo (on the review screen and on Your changes).
// After an Undo, once the list has changed (the log records the undo a moment later), focus goes to the
// row now in that place, or to the panel heading when the list is gone.
const heading = () => document.querySelector("[data-panel-heading]");
export default function OwnChanges({ items, limit = items.length }) {
  const app = useApp();
  const { panel } = app.review;
  const list = useRef(null);
  const pending = useRef(null); // the row to focus once the list has changed
  useLayoutEffect(() => {
    if (pending.current === null) return;
    const rows = list.current?.querySelectorAll(".review-item");
    (rows?.length ? rows[Math.min(pending.current, rows.length - 1)].querySelector("button") : heading())?.focus();
    pending.current = null;
  }, [items]);
  // The last one undone: the list goes, and focus goes to the heading.
  useLayoutEffect(
    () => () => {
      if (pending.current !== null) heading()?.focus();
    },
    []
  );
  const undo = async (item, at) => {
    pending.current = at; // before the log can change
    if ((await panel.onUndoStep(item.step)) !== false) return;
    pending.current = null;
    app.toast("That was changed again since, so there is nothing to undo.");
  };
  return (
    <ul className="review-list" aria-label="Your changes" ref={list}>
      {items.slice(0, limit).map((item, i) => (
        <li className="review-item" key={item.step.id}>
          <button type="button" className="review-label" onClick={() => panel.onShow(item.change)}>
            {item.text}
          </button>
          {item.step.changes.length === 1 && shown(item.change.before) !== null && item.change.before !== "" && <p className="review-was">Was: {shown(item.change.before)}</p>}
          <div className="review-buttons">
            <Button variant="line" aria-label={`Undo your change: ${item.text}`} onClick={() => undo(item, i)}>
              Undo
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
