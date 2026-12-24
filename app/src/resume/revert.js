// Taking back one change of the review (review.js): the earlier value for that one field, bullet,
// entry, tag or setting. Apart from review.js so it loads with the review screen, not with the
// editor. Tested in review.test.js, beside the diff it takes back. Pure: no storage, no React.

import { isCustom } from "./model";

const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const lines = (text) => (text ? text.split("\n") : []);

const get = (obj, path) => path.reduce((o, k) => (o == null ? o : isCustom(String(k)) && Array.isArray(o) ? o.find((c) => c.id === k) : o[k]), obj);

// Copies the containers along `path` and calls `fn` on the copy at its end.
function update(resume, path, fn) {
  const root = clone(resume);
  fn(get(root, path), root);
  return root;
}

function setAt(resume, path, value) {
  const parent = path.slice(0, -1);
  const last = path[path.length - 1];
  return update(resume, parent, (o) => {
    if (value === undefined) delete o[last];
    else o[last] = clone(value);
  });
}

// `resume` with `change` taken back: the earlier value for that one field,
// bullet, entry, tag or setting, and nothing else.
export function revertChange(resume, change) {
  const { path } = change;
  if (change.line !== undefined) {
    const current = lines(get(resume, path) ?? "");
    if (change.kind === "added") current.splice(change.line, 1);
    else if (change.kind === "removed") current.splice(Math.min(change.line, current.length), 0, change.before);
    else current[change.line] = change.before;
    return setAt(resume, path, current.join("\n"));
  }
  if (change.tag !== undefined) {
    return update(resume, path, (list, root) => {
      const s = path[0];
      root[s] = change.kind === "added" ? list.filter((t) => t !== change.tag) : list.includes(change.tag) ? list : [...list, change.tag];
    });
  }
  if (change.index !== undefined) {
    // A whole entry, earlier role or custom section that was added or removed.
    return update(resume, path.slice(0, -1), (o) => {
      const k = path[path.length - 1];
      const list = o[k] ?? [];
      if (change.kind === "added") {
        const at = change.id ? list.findIndex((c) => c.id === change.id) : change.index;
        if (at >= 0) list.splice(at, 1);
      } else list.splice(Math.min(change.index, list.length), 0, clone(change.before));
      if (k === "roles" && !list.length) delete o.roles;
      else o[k] = list;
    });
  }
  if (change.id !== undefined && path[0] === "sections") {
    return update(resume, path, (list, root) => {
      const without = list.filter((id) => id !== change.id);
      root.sections[path[1]] = change.before ? [...without, change.id] : without;
    });
  }
  if (path[0] === "sections" && path[1] === "order") return setAt(resume, path, change.before === "mode default" ? null : change.before);
  return setAt(resume, path, change.before === undefined && path[0] !== "theme" ? "" : change.before);
}

// Undo all: the changes not kept, taken back last first so earlier line and
// entry positions stay right.
export function revertAll(resume, changes) {
  return [...changes].reverse().reduce(revertChange, resume);
}
