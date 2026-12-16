import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import ThemePicker from "./ThemePicker";
import ResumeSwitcher from "./ResumeSwitcher";
import { SITE_URL, awayFromSite } from "../site";
import { saveBlob } from "./saveBlob";

const REPO_URL = "https://github.com/nasif-naseef/shortlist-resume";
const HOLD_MS = 2000; // matches the 2s linear fill in .hold.is-holding .hold-fill

// Autosave fires on every keystroke, so this never animates. Only the rare
// error state draws attention, and it says how to recover in its own words,
// with a way to keep what is on screen first (onBackup).
function SaveStatus({ saved, onBackup }) {
  return (
    <span className={saved ? "save-status" : "save-status is-error"} role="status">
      <Icon name={saved ? "check" : "alert"} />
      <span className="save-status-text">
        {saved ? "Saved in this browser" : "Not saved: storage is full. Remove the photo or clear site data to free space."}
        {!saved && onBackup && (
          <>
            {" "}
            <button type="button" className="save-status-backup" onClick={onBackup}>
              Save a backup file
            </button>
          </>
        )}
      </span>
    </span>
  );
}

// Clear all, two ways. Press and hold to clear at once: a fill sweeps across in
// 2s (slow, while you decide) and snaps back in 200ms if you let go (fast, the
// system responding). A plain click, or Enter, asks for confirmation instead.
function ClearButton({ onClear, onConfirmClear }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef(null);
  const completed = useRef(false);

  const stop = () => {
    clearTimeout(timer.current);
    setHolding(false);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const onPointerDown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    completed.current = false;
    setHolding(true);
    timer.current = setTimeout(() => {
      completed.current = true;
      setHolding(false);
      onClear();
    }, HOLD_MS);
  };

  const onClick = () => {
    // The hold already cleared; the click that follows the release is not a second request.
    if (completed.current) {
      completed.current = false;
      return;
    }
    onConfirmClear();
  };

  return (
    <button
      type="button"
      className={holding ? "btn btn-danger-ghost hold is-holding" : "btn btn-danger-ghost hold"}
      onPointerDown={onPointerDown}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onClick={onClick}
      aria-label="Clear all"
      aria-description="Hold for two seconds to clear at once, or click to confirm first."
      data-tip="Hold to clear, or click to confirm"
    >
      <Icon name="reset" />
      <span className="btn-label-sm">Clear all</span>
      <span className="hold-fill" aria-hidden="true">
        <Icon name="reset" />
        <span className="btn-label-sm">Clear all</span>
      </span>
    </button>
  );
}

function Header({ library, personName = "", theme, mode, saved, unsaved = null, themeActions, onClear, onConfirmClear, onPrint, canPrint, onConnect, liveOn }) {
  const saveBackup = () => {
    const { filename, text } = library.backup(library.index.active, unsaved.resume);
    saveBlob(filename, new Blob([text], { type: "application/json" }));
    unsaved.markBackedUp();
  };
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          <svg viewBox="96 116 320 280" width="14" height="14">
            <rect x="112" y="132" width="288" height="64" rx="32" fill="currentColor" />
            <rect x="112" y="228" width="200" height="64" rx="32" fill="currentColor" />
            <rect x="112" y="324" width="112" height="64" rx="32" fill="currentColor" />
            <circle className="brand-dot" cx="372" cy="356" r="44" />
          </svg>
        </span>
        <span className="brand-name">Shortlist</span>
        <span className="brand-short" aria-hidden="true">
          Shortlist
        </span>
        {library && (
          <>
            <span className="brand-sep" aria-hidden="true">
              /
            </span>
            <ResumeSwitcher library={library} currentName={personName} unsaved={unsaved} />
          </>
        )}
      </div>
      <div className="topbar-actions">
        <SaveStatus saved={saved} onBackup={library && unsaved ? saveBackup : null} />
        {/* The landing page: what the app is, the three modes, where data is kept. */}
        <a className="btn btn-ghost hide-sm" href="welcome/" data-tip="What this is and how it works">
          About
        </a>
        {/* Resumes live in each address's own browser storage, so the two don't share them. */}
        {awayFromSite(window.location) && (
          <a
            className="btn btn-ghost hide-sm"
            href={SITE_URL}
            target="_blank"
            rel="noreferrer"
            aria-description="Shortlist on the web. Resumes saved here don't show there."
            data-tip="Shortlist on the web. Resumes saved here don't show there."
          >
            Website
          </a>
        )}
        <a
          className="btn btn-ghost btn-icon hide-sm"
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          aria-label="Source code on GitHub"
          data-tip="Source code on GitHub"
        >
          <Icon name="github" />
        </a>
        <span className="topbar-divider" aria-hidden="true" />
        {/* Only where the server that serves this page offers live sessions. */}
        {onConnect && (
          <button
            type="button"
            className={liveOn ? "btn btn-ghost is-live" : "btn btn-ghost"}
            onClick={onConnect}
            data-tip={liveOn ? "An AI can edit this resume: see the address or end it" : "Let an AI chat or agent edit this resume"}
          >
            <Icon name="plug" />
            <span className="btn-label-sm">{liveOn ? "AI connected" : "Connect your AI"}</span>
          </button>
        )}
        <ThemePicker theme={theme} mode={mode} {...themeActions} />
        <ClearButton onClear={onClear} onConfirmClear={onConfirmClear} />
        <button
          type="button"
          className="btn btn-primary"
          onClick={onPrint}
          disabled={!canPrint}
          aria-label="Print / PDF"
          aria-description="Print, or save as a PDF from the print dialog"
          aria-keyshortcuts="Control+P Meta+P"
          data-tip="Print or save as PDF · Ctrl/⌘ P"
        >
          <Icon name="printer" />
          <span className="btn-label-sm">Print / PDF</span>
        </button>
      </div>
    </header>
  );
}

export default Header;
