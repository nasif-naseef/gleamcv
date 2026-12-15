import { useRef } from "react";

// The changes an agent made, listed for review above the editor: Keep or Undo
// each one, or all of them. Nothing is discarded unless the person asks: the
// list stays (across reloads) until every change is kept or undone.
function ReviewChanges({ changes, onKeep, onUndo, onKeepAll, onUndoAll, onShow }) {
  const box = useRef(null);
  if (!changes.length) return null;

  // After a row goes, focus the next row's first button (or the heading), so
  // keyboard users keep their place.
  const act = (fn, change, at) => {
    fn(change);
    requestAnimationFrame(() => {
      const rows = box.current?.querySelectorAll(".review-item");
      const next = rows?.[Math.min(at, rows.length - 1)]?.querySelector("button");
      (next ?? box.current?.querySelector("h2"))?.focus();
    });
  };
  const count = changes.length === 1 ? "1 change" : `${changes.length} changes`;

  return (
    <section className="review" aria-labelledby="review-title" ref={box}>
      <div className="review-head">
        <h2 id="review-title" tabIndex={-1}>
          {count} to review
        </h2>
        <div className="review-all">
          <button type="button" className="btn btn-secondary" onClick={onUndoAll}>
            Undo all
          </button>
          <button type="button" className="btn btn-primary" onClick={onKeepAll}>
            Keep all
          </button>
        </div>
      </div>
      <p className="review-hint">Your agent changed this resume. Undo puts back the earlier value for that one change.</p>
      <ul className="review-list" aria-label="Changes to review">
        {changes.map((c, i) => (
          <li className="review-item" key={c.key} data-kind={c.kind}>
            <button type="button" className="review-label" onClick={() => onShow(c)} title={c.before !== undefined && typeof c.before === "string" ? `Was: ${c.before}` : undefined}>
              {c.text}
            </button>
            <button type="button" className="btn btn-ghost" aria-label={`Undo: ${c.text}`} onClick={() => act(onUndo, c, i)}>
              Undo
            </button>
            <button type="button" className="btn btn-ghost" aria-label={`Keep: ${c.text}`} onClick={() => act(onKeep, c, i)}>
              Keep
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default ReviewChanges;
