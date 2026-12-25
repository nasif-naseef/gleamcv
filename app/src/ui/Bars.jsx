import { useEffect, useRef, useState } from "react";
import { useApp } from "./context";
import { Icon } from "./icons";
import Mark from "./Mark";
import { awayFromSite, SITE_URL } from "../site";
import { isResumeEmpty } from "../resume/model";

// Where the logo goes: the website's own page for first-timers, which on this
// computer's copy (the CLI's `open`) is the site, since this copy has no landing page.
const homeHref = () => (awayFromSite(window.location) ? SITE_URL : new URL("welcome/", window.location.href).href);

// How saving is going. It is also the way to Your changes (the person's own edits, each with Undo), as the
// name beside it is the way to Your resumes. Its name is the line that shows (the long one, or the short one
// on a phone) and "Your changes"; the whole line is said again in a status of its own, because a button's
// text is not announced when it changes.
function SavedState({ short }) {
  const app = useApp();
  const ok = app.saveState === "saved";
  // Nothing written yet: say what will happen, not that something was saved.
  const idle = ok && isResumeEmpty(app.resume);
  const line = idle ? "Saves on this device" : app.savedLine;
  const open = app.view === "changes";
  return (
    <>
      <button
        type="button"
        className="saved history-link press"
        data-state={app.saveState}
        data-idle={idle || undefined}
        title="Your changes"
        aria-pressed={open}
        onClick={() => app.go(open ? "write" : "changes")}
      >
        {ok && !idle && <Icon name="check" size={17} className="saved-check" />}
        <span className="saved-long">{line}</span>
        <span className="saved-short">{idle ? "Saves here" : short}</span>
        <span className="visually-hidden">. Your changes</span>
        {/* What the button opens, for those who look rather than hover. */}
        <Icon name="history" size={17} className="history-icon" />
      </button>
      <span className="visually-hidden" role="status">
        {line}
      </span>
    </>
  );
}

// Top left: the logo, the name of the resume (opens the list of resumes) and
// how saving is going (opens Your changes). Changes waiting for review show there instead.
export function LeftBar({ menuOpen, onMenu, follow }) {
  const app = useApp();
  const waiting = app.review.count;
  return (
    <header className="bar bar-left glass lens" ref={follow}>
      <a className="brand press" href={homeHref()} aria-label="GleamCV, home">
        <Mark size={28} saved={app.saveCount} />
        <span className="brand-name">GleamCV</span>
      </a>
      <button
        type="button"
        className="who press"
        onClick={() => app.go(app.view === "resumes" ? "write" : "resumes")}
        aria-label={`${app.resumeTitle}. Your resumes`}
        aria-pressed={app.view === "resumes"}
      >
        <span dir="auto">{app.resumeTitle}</span>
        <Icon name="down" size={16} />
      </button>
      {waiting > 0 ? (
        <button type="button" className="saved review-link press" onClick={() => app.go("review")}>
          <Icon name="spark" size={17} />
          <span>{waiting === 1 ? "1 change to review" : `${waiting} changes to review`}</span>
        </button>
      ) : (
        <SavedState short={app.saveState === "saved" ? "Saved" : "Not saved"} />
      )}
      <button
        type="button"
        className="icon-btn menu-btn press"
        aria-label="Menu"
        aria-expanded={menuOpen}
        aria-controls="phone-menu"
        aria-haspopup="true"
        onClick={onMenu}
      >
        <Icon name={menuOpen ? "x" : "menu"} />
      </button>
    </header>
  );
}

// What the top-right bar holds, as one list of actions: Look, Connect AI,
// Cover letter, Jobs, light or dark, Save as PDF. The bar on a wide screen and the menu on a phone
// are the same list, so they cannot drift apart.
export function useTools() {
  const app = useApp();
  const dark = app.theme.scheme === "dark";
  const tools = [
    {
      id: "look",
      label: "Look",
      icon: "look",
      run: () => app.go(app.view === "look" ? "write" : "look"),
      pressed: app.view === "look",
      swatch: app.resume.theme.primary,
    },
    {
      id: "connect",
      label: "Connect AI",
      icon: "spark",
      run: () => app.go(app.view === "connect" ? "write" : "connect"),
      pressed: app.view === "connect",
    },
    {
      id: "letter",
      label: "Cover letter",
      icon: "letter",
      run: () => app.go(app.view === "letter" ? "write" : "letter"),
      pressed: app.view === "letter",
    },
    {
      id: "jobs",
      label: "Jobs",
      icon: "file",
      run: () => app.go(app.view === "jobs" && !app.params?.id ? "write" : "jobs"),
      pressed: app.view === "jobs",
    },
    { id: "scheme", label: dark ? "Switch to light" : "Switch to dark", icon: "sun", iconOnly: true, run: app.theme.toggle },
    { id: "pdf", label: "Save as PDF", icon: "save", run: app.savePdf, primary: true },
  ];
  // The first question, with nothing written: there is no resume to look at or save yet, only light or dark.
  return app.view === "start" && isResumeEmpty(app.resume) ? tools.filter((tool) => tool.id === "scheme") : tools;
}

// Top right on a wide screen.
export function RightBar({ follow }) {
  const tools = useTools();
  return (
    <div className="bar bar-right glass lens" role="group" aria-label="Page tools" ref={follow}>
      {tools.map((tool) =>
        tool.primary ? (
          <button key={tool.id} type="button" className="btn solid press" onClick={tool.run} data-pulse>
            <Icon name={tool.icon} size={19} />
            {tool.label}
          </button>
        ) : tool.iconOnly ? (
          <button key={tool.id} type="button" className="icon-btn press" aria-label={tool.label} onClick={tool.run}>
            <Icon name={tool.icon} />
          </button>
        ) : (
          <button key={tool.id} type="button" className="tool press" aria-pressed={tool.pressed} onClick={tool.run}>
            {tool.swatch ? <i className="swatch" style={{ "--swatch": tool.swatch }} /> : null}
            {tool.label}
          </button>
        ),
      )}
    </div>
  );
}

// On a phone, the same actions in a menu under the bar.
export function PhoneMenu({ open, onClose }) {
  const tools = useTools();
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      onClose(true);
    };
    const onDown = (e) => {
      if (!e.target.closest("#phone-menu, .menu-btn")) onClose(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    box.current?.querySelector("button")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, onClose]);
  return (
    <div id="phone-menu" className="phone-menu glass" ref={box} hidden={!open} role="group" aria-label="Page tools">
      {tools.map((tool) => (
        <button
          key={tool.id}
          type="button"
          className={`phone-menu-item press ${tool.primary ? "primary" : ""}`}
          aria-pressed={tool.pressed}
          onClick={() => {
            onClose(false);
            tool.run();
          }}
        >
          {tool.swatch ? <i className="swatch" style={{ "--swatch": tool.swatch }} /> : <Icon name={tool.icon} size={20} />}
          {tool.label}
        </button>
      ))}
    </div>
  );
}

// The menu's open state, and where focus goes when it closes.
export function useMenu() {
  const [open, setOpen] = useState(false);
  const close = (restore) => {
    setOpen(false);
    if (restore) document.querySelector(".menu-btn")?.focus();
  };
  return { open, toggle: () => setOpen((o) => !o), close };
}
