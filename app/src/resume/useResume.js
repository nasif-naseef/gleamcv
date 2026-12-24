import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_PALETTE, OPTIONAL_SECTIONS, STORAGE_KEY, blankEntry, clearResume, emptyResume, entriesOf, isCustom,
  isResumeEmpty, newCustomSection, readResume, sectionOrder,
} from "./model";
import { browserStore } from "./browserStore";
import { heldCopy } from "./store";
import { useSaved } from "./useSaved";
import { getMode } from "./modes";
import { newResume, resetStyle, restyle, withAudience } from "./styles";
import { applyCard } from "./deal";

const isBlank = (entry) => Object.values(entry).every((v) => !v.trim());

// Replace the entries of a section, built-in or custom.
function withEntries(r, section, list) {
  if (!isCustom(section)) return { ...r, [section]: list };
  return { ...r, custom: r.custom.map((c) => (c.id === section ? { ...c, entries: list } : c)) };
}

// Holds the whole resume in one piece of state and saves it on every change.
// `key` is the resume's storage key (see library.js). `locked` stops saving
// (an older tab that has met a newer saved copy waits for its owner; see
// ui/safety): nothing is written until it is false again. A save over a copy
// another tab saved since this one read it is refused, and `onStale` hears of it
// (useSaved.js).
export function useResume(key = STORAGE_KEY, { locked = false, onStale } = {}) {
  // Lazy initialiser: read storage once, synchronously, before the first render,
  // with the version it was read at (store.js).
  const [first] = useState(() => {
    const { resume: read, version } = readResume(window.localStorage, key);
    return { read, copy: heldCopy(browserStore(window.localStorage), key, version) };
  });
  const { copy } = first;
  const [resume, setResume] = useState(first.read);
  // The last removed entry (or, after Clear all, the whole resume), kept so
  // the removal can be undone.
  const [removed, setRemoved] = useState(null);

  // An empty resume nobody has touched is not written: opening the editor on a
  // blank page must not look like saved work (a first visit still gets its Start
  // screen on reload). The first change, even choosing what it is for, saves.
  const opened = useRef(resume);
  const saved = useSaved(copy, resume, {
    locked,
    onStale,
    skip: (r) => r === opened.current && isResumeEmpty(r) && window.localStorage.getItem(key) === null,
  });

  // Closing the tab while the last write failed would lose what is on screen.
  useEffect(() => {
    if (saved) return;
    const ask = (event) => {
      event.preventDefault();
      event.returnValue = ""; // some browsers only ask when this is set
    };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [saved]);

  const setInfo = useCallback(
    (field, value) => setResume((r) => ({ ...r, info: { ...r.info, [field]: value } })),
    []
  );

  const setLetter = useCallback(
    (field, value) => setResume((r) => ({ ...r, letter: { ...r.letter, [field]: value } })),
    []
  );

  const updateEntry = useCallback(
    (section, index, field, value) =>
      setResume((r) =>
        withEntries(r, section, entriesOf(r, section).map((entry, i) => (i === index ? { ...entry, [field]: value } : entry)))
      ),
    []
  );

  const addEntry = useCallback(
    (section) => setResume((r) => withEntries(r, section, [...entriesOf(r, section), blankEntry(section)])),
    []
  );

  const removeEntry = useCallback(
    (section, index) =>
      setResume((r) => {
        const list = entriesOf(r, section);
        const entry = list[index];
        setRemoved(isBlank(entry) ? null : { section, index, entry });
        const rest = list.filter((_, i) => i !== index);
        return withEntries(r, section, rest.length ? rest : [blankEntry(section)]);
      }),
    []
  );

  // Reads `removed` from render rather than nesting updaters, which
  // StrictMode would run twice and insert the entry twice.
  const undoRemove = useCallback(() => {
    if (!removed) return;
    const { section, index, entry } = removed;
    setRemoved(null);
    // Clear all keeps the mode the user is in now; everything else comes back.
    if (section === "all") return setResume((r) => ({ ...removed.resume, mode: r.mode }));
    if (section === "custom") {
      return setResume((r) => {
        const custom = [...r.custom];
        custom.splice(Math.min(index, custom.length), 0, entry);
        return { ...r, custom };
      });
    }
    setResume((r) => {
      const current = entriesOf(r, section);
      // Removing the only entry left a blank one in its place; replace it.
      const list = current.length === 1 && isBlank(current[0]) ? [] : [...current];
      list.splice(Math.min(index, list.length), 0, entry);
      return withEntries(r, section, list);
    });
  }, [removed]);

  const dismissUndo = useCallback(() => setRemoved(null), []);
  // Once something is typed into a cleared resume, Undo is no longer offered: it would put the old
  // resume over the new words. (Clear keeps a copy of the old one in the Resumes list.)
  useEffect(() => {
    if (removed?.section === "all" && JSON.stringify(resume) !== removed.clearedJson) setRemoved(null);
  }, [resume, removed]);

  const moveEntry = useCallback(
    (section, index, step) =>
      setResume((r) => {
        const list = [...entriesOf(r, section)];
        const to = index + step;
        if (to < 0 || to >= list.length) return r;
        [list[index], list[to]] = [list[to], list[index]];
        return withEntries(r, section, list);
      }),
    []
  );

  const addTag = useCallback((section, text) => {
    const tag = text.trim();
    if (!tag) return;
    setResume((r) => ({ ...r, [section]: [...r[section], tag] }));
  }, []);

  const removeTag = useCallback(
    (section, index) => setResume((r) => ({ ...r, [section]: r[section].filter((_, i) => i !== index) })),
    []
  );

  // A new template puts on its own look (styles.js); changes to the look are
  // kept for the template they were made in.
  const setTheme = useCallback(
    (patch) => setResume((r) => restyle({ ...r, theme: { ...r.theme, ...patch } })),
    []
  );

  const resetLook = useCallback(() => setResume((r) => resetStyle(r)), []);
  // A dealt style idea (deal.js): its template, with its colours and font as your changes.
  const applyStyle = useCallback((card) => setResume((r) => applyCard(r, card)), []);

  const choosePalette = useCallback(
    (index) =>
      setResume((r) => {
        const [primary, secondary] = r.theme.palette[index];
        return { ...r, theme: { ...r.theme, primary, secondary, activeIndex: index } };
      }),
    []
  );

  // Saving a custom palette also applies it. Saving one that exists just selects it.
  const savePalette = useCallback(
    (pair) =>
      setResume((r) => {
        const key = pair.join().toLowerCase();
        const existing = r.theme.palette.findIndex((p) => p.join().toLowerCase() === key);
        const palette = existing === -1 ? [...r.theme.palette, pair] : r.theme.palette;
        const activeIndex = existing === -1 ? palette.length - 1 : existing;
        return { ...r, theme: { ...r.theme, palette, primary: pair[0], secondary: pair[1], activeIndex } };
      }),
    []
  );

  // Only palettes the user added can be removed.
  const removePalette = useCallback(
    (index) =>
      setResume((r) => {
        if (index < DEFAULT_PALETTE.length) return r;
        const palette = r.theme.palette.filter((_, i) => i !== index);
        const { activeIndex } = r.theme;
        const next = activeIndex === index ? -1 : activeIndex > index ? activeIndex - 1 : activeIndex;
        return { ...r, theme: { ...r.theme, palette, activeIndex: next } };
      }),
    []
  );

  // A new audience brings its own hints and suggested look; a section order the person made, and the
  // hidden sections, stay (the screen offers the new audience's order, with an undo).
  const setMode = useCallback((mode) => setResume((r) => withAudience(r, mode)), []);

  // Moves a section one place up or down the printed page. The first move
  // copies the mode's order, so the resume then keeps its own.
  const moveSection = useCallback(
    (id, step) =>
      setResume((r) => {
        const order = sectionOrder(r, getMode(r.mode));
        const from = order.indexOf(id);
        const to = from + step;
        if (from === -1 || to < 0 || to >= order.length) return r;
        [order[from], order[to]] = [order[to], order[from]];
        return { ...r, sections: { ...r.sections, order } };
      }),
    []
  );

  const toggleSection = useCallback(
    (id) =>
      setResume((r) => {
        const { hidden } = r.sections;
        const next = hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id];
        return { ...r, sections: { ...r.sections, hidden: next } };
      }),
    []
  );

  // Starts a section on a new printed page, or stops doing so.
  const toggleNewPage = useCallback(
    (id) =>
      setResume((r) => {
        const { newPage } = r.sections;
        const next = newPage.includes(id) ? newPage.filter((n) => n !== id) : [...newPage, id];
        return { ...r, sections: { ...r.sections, newPage: next } };
      }),
    []
  );

  // Resets order and visibility; which sections the resume has stays as it is.
  const resetSections = useCallback(
    () => setResume((r) => ({ ...r, sections: { ...r.sections, order: null, hidden: [] } })),
    []
  );

  // Adds an optional section, or a new custom one. Returns the new section's id.
  const addSection = useCallback((kind) => {
    if (OPTIONAL_SECTIONS.includes(kind)) {
      setResume((r) => ({
        ...r,
        sections: {
          ...r.sections,
          added: r.sections.added.includes(kind) ? r.sections.added : [...r.sections.added, kind],
          hidden: r.sections.hidden.filter((h) => h !== kind),
        },
      }));
      return kind;
    }
    const section = newCustomSection();
    setResume((r) => ({ ...r, custom: [...r.custom, section] }));
    return section.id;
  }, []);

  // An optional section leaves the editor but keeps its content, so adding it
  // back restores it. A custom section is deleted, with undo.
  const removeSection = useCallback(
    (id) =>
      setResume((r) => {
        if (!isCustom(id)) return { ...r, sections: { ...r.sections, added: r.sections.added.filter((a) => a !== id) } };
        const index = r.custom.findIndex((c) => c.id === id);
        if (index === -1) return r;
        const section = r.custom[index];
        const empty = !section.title.trim() && section.entries.every(isBlank);
        setRemoved(empty ? null : { section: "custom", index, entry: section });
        return { ...r, custom: r.custom.filter((c) => c.id !== id) };
      }),
    []
  );

  const renameSection = useCallback(
    (id, title) => setResume((r) => ({ ...r, custom: r.custom.map((c) => (c.id === id ? { ...c, title } : c)) })),
    []
  );

  // Clearing content keeps the chosen audience mode and paper. The cleared resume is
  // held for the undo toast: the one destructive action is never final at once.
  const reset = useCallback(() => {
    clearResume(window.localStorage, key);
    copy.cleared();
    setResume((r) => {
      const cleared = newResume(r.theme.paper, r.mode);
      setRemoved({ section: "all", resume: r, clearedJson: JSON.stringify(cleared) });
      return cleared;
    });
  }, [key, copy]);

  // Puts a whole resume in place (reviewing an agent's changes: Undo).
  const replaceResume = useCallback((next) => setResume(next), []);

  return useMemo(
    () => ({
      resume, saved, removed, replaceResume,
      setInfo, updateEntry, addEntry, removeEntry, undoRemove, dismissUndo, moveEntry,
      addTag, removeTag, setTheme, resetLook, applyStyle, choosePalette, savePalette, removePalette, setMode, reset,
      moveSection, toggleSection, toggleNewPage, resetSections, addSection, removeSection, renameSection, setLetter,
    }),
    [resume, saved, removed, replaceResume, setInfo, updateEntry, addEntry, removeEntry, undoRemove, dismissUndo, moveEntry,
      addTag, removeTag, setTheme, resetLook, applyStyle, choosePalette, savePalette, removePalette, setMode, reset,
      moveSection, toggleSection, toggleNewPage, resetSections, addSection, removeSection, renameSection, setLetter]
  );
}
