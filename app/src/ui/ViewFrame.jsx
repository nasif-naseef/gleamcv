import { useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useApp } from "./context";
import { useChrome } from "./chrome";
import { Button } from "./controls";

// The frame every view puts itself in: the heading (the question or the name
// of the screen), an optional line under it, the content, and the panel's
// footer (a quiet note on the left, one main action on the right).
//
//   <ViewFrame title="Choose a look" note="Fits one page" next={{ label: "Done", onClick: () => go("write") }} dock={false}>
//     ...controls...
//   </ViewFrame>
//
// - title: plain words, a question where a question helps. Never blank.
// - dock: false hides the section bar (every screen that is not writing).
// - sheet: "full", "half", "look" (half, but higher up) or "writing" (half when coming from another kind of screen; a height the person chose while writing stays), where the phone sheet goes when this screen opens.
// - next: { label, onClick, icon } the footer's main button; icon is "next", "check" or "save".
// When a screen opens, the panel scrolls to the top and focus moves to the
// heading (unless the move asked to keep focus where it was).
export default function ViewFrame({ title, lede, note, next, dock = true, sheet, className = "", children }) {
  const app = useApp();
  const chrome = useChrome();
  const heading = useRef(null);

  useLayoutEffect(() => {
    chrome.scrollTo(0);
    if (app.consumeFocus()) heading.current?.focus({ preventScroll: true });
    // Once, when this screen appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useLayoutEffect(() => {
    chrome.setDock(dock);
  }, [dock, chrome]);
  useEffect(() => {
    if (sheet) chrome.setSheet(sheet);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet]);

  const foot =
    (note || next) && chrome.foot
      ? createPortal(
          <>
            <span className="foot-note">{note}</span>
            {next && (
              <Button variant="solid" className="foot-next" iconAfter={next.icon ?? "next"} onClick={next.onClick} disabled={next.disabled}>
                {next.label}
              </Button>
            )}
          </>,
          chrome.foot
        )
      : null;

  return (
    <div className={`view ${className}`.trim()}>
      <h1 className="panel-title display" tabIndex={-1} ref={heading} data-panel-heading>
        {title}
      </h1>
      {lede && <p className="lede view-lede">{lede}</p>}
      <div className="pane">{children}</div>
      {foot}
    </div>
  );
}
