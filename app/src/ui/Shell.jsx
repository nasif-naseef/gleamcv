import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "./context";
import { ChromeContext } from "./chrome";
import { LeftBar, PhoneMenu, RightBar, useMenu } from "./Bars";
import Panel from "./Panel";
import SectionBar from "./SectionBar";
import Stage from "./Stage";
import Toast from "./Toast";
import LoadBoundary from "./LoadBoundary";
import { Button, Notice } from "./controls";
import Room from "./room/Room";
import { VIEWS, isWriteView, viewComponent } from "./registry";
import { isShort, useKeyboardLift, usePhoneSheet } from "./sheet";
import { applyLens } from "./lens";
import { Banners } from "./Banners";
import "./tokens.css";
import "./glass.css";
import "./shell.css";
import "./toast.css";
import "./print.css";

// A screen whose file did not arrive. The page and everything typed stay.
const NotLoaded = ({ title }) => (
  <div className="view">
    <h1 className="panel-title display" tabIndex={-1} data-panel-heading>{title}</h1>
    <Notice tone="error" title="This screen did not load" action={<Button variant="line" onClick={() => window.location.reload()}>Load again</Button>}>
      Check your connection, then load it again. Your resume is saved in this browser.
    </Notice>
  </div>
);

// The frame: the room behind, the page on the right, the two bars at the top,
// the panel on the left, the section bar at the bottom, and the messages.
// Every screen is a view (registry.js) shown inside the panel.
export default function Shell() {
  const app = useApp();
  const sheet = usePhoneSheet();
  const menu = useMenu();
  const [dock, setDock] = useState(true);
  const [foot, setFoot] = useState(null);
  const scroll = useRef(null);
  const shell = useRef(null);
  const inWriting = useRef(false);

  const chrome = useMemo(
    () => ({
      foot,
      scrollTo: (y) => scroll.current && (scroll.current.scrollTop = y),
      setDock,
      setSheet: (name) => {
        if (!sheet.phone) return;
        // Between writing screens the height the person chose stays; coming from anywhere else it opens at the middle.
        if (name === "writing" && inWriting.current) return;
        inWriting.current = name === "writing";
        sheet.setStop(name === "full" || isShort() ? 0 : 1, undefined, name === "look");
      },
      // A notice that needs seeing lifts a sheet that is down to its handle.
      raiseSheet: () => sheet.phone && sheet.stop === 2 && sheet.setStop(1),
    }),
    [foot, sheet.phone, sheet.stop, sheet.setStop]
  );

  // A screen that is not writing (and sets no height) ends the run of writing screens.
  useEffect(() => {
    if (!isWriteView(app.view)) inWriting.current = false;
  }, [app.view]);
  useKeyboardLift({ phone: sheet.phone, lift: sheet.lift, scroll });

  // Bent-light edges on the small bars only, never on the editing panel.
  const lens = useCallback((el) => (el ? applyLens(el) : undefined), []);
  // The section bar also moves with the phone sheet.
  const followWith = useCallback(
    (el) => {
      const stopLens = lens(el);
      const stopFollow = sheet.follow(el);
      return () => {
        stopLens?.();
        stopFollow?.();
      };
    },
    [lens, sheet.follow]
  );

  // The Room slows down for slow machines: take the bent-light filter off too.
  const onSlow = useCallback(() => document.documentElement.setAttribute("data-cheap", ""), []);

  // Escape goes back to writing, unless something open has its own Escape.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape" || e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (isWriteView(app.view) || document.querySelector("dialog[open], [role=dialog], [role=alertdialog], [aria-modal=true]")) return;
      app.go("write");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [app]);

  const title = VIEWS[app.view]?.title ?? "";
  const View = viewComponent(app.view);
  return (
    <ChromeContext.Provider value={chrome}>
      <div className="shell" ref={shell} data-view={app.view} data-dock={dock ? "" : "off"} data-moved={app.moves > 0 || undefined}>
        <Room pace={0.5} onSlow={onSlow} />
        <a
          className="skip-link"
          href="#panel"
          onClick={(e) => {
            e.preventDefault();
            document.querySelector("[data-panel-heading]")?.focus();
          }}
        >
          Skip to the editor
        </a>
        <LeftBar menuOpen={menu.open} onMenu={menu.toggle} follow={lens} />
        <RightBar follow={lens} />
        <PhoneMenu open={menu.open} onClose={menu.close} />
        <Panel sheet={sheet} scroll={scroll} setFoot={setFoot} title={title} notices={<Banners />}>
          <LoadBoundary of={app.view} fallback={<NotLoaded title={title} />}>
            <Suspense fallback={<div className="view view-loading" aria-busy="true"><p className="panel-title display">{title}</p></div>}>
              <View />
            </Suspense>
          </LoadBoundary>
        </Panel>
        <SectionBar hidden={!dock} follow={followWith} />
        {/* After the editor in the page, so the keyboard reaches the editor first (it sits behind the bars on screen). */}
        <Stage />
        <div className="toast-region" role="status" aria-live="polite">
          <Toast item={app.toasts.undo} label="undo" />
          <Toast item={app.toasts.message && { ...app.toasts.message, onDismiss: app.toasts.dismissMessage }} label="message" />
        </div>
        {/* Says which screen opened, for screen readers. */}
        <Announce view={app.view} moves={app.moves} title={title} />
      </div>
    </ChromeContext.Provider>
  );
}

// "Choose a look" is spoken when that screen opens (not when the page loads).
function Announce({ moves, title }) {
  const [text, setText] = useState("");
  useEffect(() => {
    if (moves) setText(title);
  }, [moves, title]);
  return (
    <p className="visually-hidden" role="status" aria-live="polite" data-announce>
      {text}
    </p>
  );
}
