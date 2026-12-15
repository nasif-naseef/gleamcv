import { useEffect, useId, useRef } from "react";
import { Icon } from "./icons";
import { SECTION_LABELS } from "./SectionNav";
import { CORE_SECTIONS } from "../resume/model";

// Add, reorder, hide and remove sections for this resume. A row under the
// section grid opens it. A native popover: light-dismiss and Escape for free.
// Moves are instant: they're repeated, and the tab numbers already show them.
function SectionArranger({
  order, hidden, labels = {}, addable = [], custom, modeLabel,
  newPage = [], canStartPage = () => true,
  onMove, onToggle, onReset, onAdd, onRemove, onNewPage,
}) {
  const id = useId();
  const panelId = `arrange-${id}`;
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const nameOf = (sid) => labels[sid] ?? SECTION_LABELS[sid];

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const place = (e) => {
      if (e.newState !== "open" || !triggerRef.current) return;
      const r = triggerRef.current.getBoundingClientRect();
      // Hang below the trigger, but move up rather than run off a short window.
      const top = Math.max(8, Math.min(r.bottom + 6, window.innerHeight - 480));
      panel.style.top = `${top}px`;
      panel.style.maxHeight = `${window.innerHeight - top - 8}px`;
      panel.style.left = `${Math.max(8, Math.min(r.right - 320, window.innerWidth - 328))}px`;
    };
    panel.addEventListener("beforetoggle", place);
    return () => panel.removeEventListener("beforetoggle", place);
  }, []);

  // Adding closes the panel: the new section's tab opens, ready to type in.
  const add = (kind) => {
    panelRef.current?.hidePopover?.();
    onAdd(kind);
  };

  let n = 1; // Profile is 01
  return (
    <div className="section-tools">
      <span className="section-tools-note">Numbers show print order</span>
      <button
        ref={triggerRef}
        type="button"
        className="section-arrange"
        popoverTarget={panelId}
        data-tip="Add, reorder or hide sections"
      >
        <Icon name="plus" />
        <span>Add &amp; arrange</span>
        {(custom || hidden.length > 0) && <span className="arrange-dot" aria-label="customised" />}
      </button>
      <div ref={panelRef} id={panelId} popover="auto" className="arrange-panel" aria-label="Arrange sections">
        <h2 className="group-title">Sections on the page</h2>
        <p className="arrange-note">
          Profile always comes first. Hidden sections keep what you wrote. The page button starts a section on a new page
          {order.some((sid) => !canStartPage(sid)) ? " (main column only)" : ""}.
        </p>
        <ol className="arrange-list">
          {order.map((sid, i) => {
            const off = hidden.includes(sid);
            const label = nameOf(sid);
            if (!off) n += 1;
            return (
              <li key={sid} className={off ? "arrange-row is-off" : "arrange-row"}>
                <span className="arrange-n" aria-hidden="true">
                  {off ? "––" : String(n).padStart(2, "0")}
                </span>
                <label className="arrange-label">
                  <input type="checkbox" checked={!off} onChange={() => onToggle(sid)} aria-label={`Show ${label}`} />
                  <span>{label}</span>
                </label>
                {onNewPage && canStartPage(sid) ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon arrange-page"
                    aria-label={`Start ${label} on a new page`}
                    aria-pressed={newPage.includes(sid)}
                    data-tip="Start on a new page"
                    onClick={() => onNewPage(sid)}
                  >
                    <Icon name="newPage" />
                  </button>
                ) : (
                  <span aria-hidden="true" />
                )}
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  aria-label={`Move ${label} up`}
                  disabled={i === 0}
                  onClick={() => onMove(sid, -1)}
                >
                  <Icon name="up" />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  aria-label={`Move ${label} down`}
                  disabled={i === order.length - 1}
                  onClick={() => onMove(sid, 1)}
                >
                  <Icon name="down" />
                </button>
                {CORE_SECTIONS.includes(sid) ? (
                  <span aria-hidden="true" />
                ) : (
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon arrange-remove"
                    aria-label={`Remove ${label}`}
                    onClick={() => onRemove(sid)}
                  >
                    <Icon name="x" />
                  </button>
                )}
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          className="btn btn-secondary btn-block"
          disabled={!custom && hidden.length === 0}
          onClick={onReset}
        >
          <Icon name="reset" />
          Use the {modeLabel} order
        </button>

        <h2 className="group-title">Add a section</h2>
        <div className="add-sections">
          {addable.map((kind) => (
            <button key={kind} type="button" className="btn btn-ghost add-section" onClick={() => add(kind)}>
              <Icon name="plus" />
              {SECTION_LABELS[kind]}
            </button>
          ))}
          <button type="button" className="btn btn-ghost add-section" onClick={() => add("custom")}>
            <Icon name="plus" />
            Custom section
          </button>
        </div>
      </div>
    </div>
  );
}

export default SectionArranger;
