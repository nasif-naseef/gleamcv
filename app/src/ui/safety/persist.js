import { useEffect, useRef } from "react";

// Asks the browser to keep this site's data when it is short of room, after the
// person's first real edit (not on arrival: a visitor who only looks is not
// asked). A refusal is remembered for a week, then asked again, because
// browsers weigh how much a site has been used.
export const PERSIST_KEY = "shortlist:persist";
const WEEK = 7 * 24 * 3600 * 1000;

const quiet = (fn, fallback = null) => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

// Returns "granted", "denied", "unsupported" or "later" (asked recently).
export async function askToKeep({ nav = navigator, storage = window.localStorage, now = Date.now() } = {}) {
  if (typeof nav.storage?.persist !== "function") return "unsupported";
  if (await nav.storage.persisted?.()) return "granted";
  const last = quiet(() => JSON.parse(storage.getItem(PERSIST_KEY)));
  if (last && last.result === "denied" && now - last.at < WEEK) return "later";
  const granted = await nav.storage.persist();
  quiet(() => storage.setItem(PERSIST_KEY, JSON.stringify({ result: granted ? "granted" : "denied", at: now })));
  return granted ? "granted" : "denied";
}

// Runs askToKeep once, the first time `resume` differs from how it opened and is not empty.
export function useKeepAfterFirstEdit(resume, isEmpty, options) {
  const opened = useRef(JSON.stringify(resume));
  const done = useRef(false);
  useEffect(() => {
    if (done.current || JSON.stringify(resume) === opened.current || isEmpty(resume)) return;
    done.current = true;
    askToKeep(options).catch(() => {});
    // `options` is for tests and never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resume, isEmpty]);
}
