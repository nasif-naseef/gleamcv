import { groupOf } from "../sections";

// Opens the place a check item points at, and puts the cursor in the field.
// `where` is { section, index?, field?, role? } (a field of the resume) or { view } (a screen).
const FALLBACK = {
  name: 'input[autocomplete="name"]',
  email: 'input[type="email"], input[autocomplete="email"]',
  contact: 'input[type="tel"], input[autocomplete="tel"]',
};

export function showWhere(app, where) {
  if (where.view) {
    app.go(where.view);
    return;
  }
  app.go(`write/${groupOf(where.section)}`, { section: where.section, entry: where.index, field: where.field });
  focusField(where);
}

// The editor draws the screen a moment after the move, and a row that is closed has to be
// opened first, so look a few times before giving up.
export function focusField(where, { tries = 25, every = 60 } = {}) {
  let left = tries;
  const step = () => {
    // The page can be gone before the last look (a test's page is taken down while one is waiting).
    if (typeof document === "undefined") return;
    const panel = document.querySelector(".panel-scroll");
    if (panel) {
      let scope = panel;
      if (where.index !== undefined) {
        const rows = [...panel.querySelectorAll("[data-entry]")];
        const row = rows[where.index];
        if (row && !row.querySelector("input, textarea")) row.querySelector("button")?.click();
        else if (row) scope = row;
      }
      const sel = where.field ? [`[data-field="${where.field}"]`, FALLBACK[where.field]].filter(Boolean).join(", ") : "input, textarea";
      // Wording fields (the summary, a job's points) are text areas without a name of their own: the
      // entry's own comes first, then one for each extra role.
      const areas = where.field && !FALLBACK[where.field] ? [...scope.querySelectorAll("textarea")] : [];
      const field = scope.querySelector(sel) ?? areas[where.role !== undefined ? 1 + where.role : 0];
      if (field) {
        field.focus({ preventScroll: true });
        field.scrollIntoView?.({ block: "center", behavior: "auto" });
        return;
      }
    }
    if (--left > 0) setTimeout(step, every);
  };
  setTimeout(step, every);
}
