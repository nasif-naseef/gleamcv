// An import in progress, kept on this device under its own key (see draft.js for its shape).
// Only reading and writing are here: Banners.jsx asks whether a draft waits on every visit, and the
// rest of the import loads with the import screen.
export const draftKey = (id) => `shortlist:import:${id}`;

export function loadDraft(id, storage = window.localStorage) {
  try {
    const raw = storage.getItem(draftKey(id));
    const draft = raw ? JSON.parse(raw) : null;
    return draft && draft.v === 1 && Array.isArray(draft.parts) ? draft : null;
  } catch {
    return null;
  }
}

export function saveDraft(id, draft, storage = window.localStorage) {
  try {
    storage.setItem(draftKey(id), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(id, storage = window.localStorage) {
  try {
    storage.removeItem(draftKey(id));
  } catch {
    // nothing to clear
  }
}
