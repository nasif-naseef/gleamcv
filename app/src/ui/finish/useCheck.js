import { useEffect, useMemo, useState } from "react";
import { check, withoutDismissed } from "../../resume/check";
import { pageTextCheck } from "./pageText";
import { useDismissed } from "./dismissed";

// The result of the check for the open resume, hints put away left out, and the page's own text check.
export function useCheck(app) {
  const { resume, pages, id, previewRef } = app;
  const dismissed = useDismissed(id);
  const whole = useMemo(() => check(resume, pages), [resume, pages]);
  const shown = useMemo(() => withoutDismissed(whole, dismissed.list), [whole, dismissed.list]);
  const [page, setPage] = useState({ ok: null, missing: [] });
  useEffect(() => {
    const t = setTimeout(() => setPage(pageTextCheck(previewRef.current, resume)), 300);
    return () => clearTimeout(t);
  }, [resume, previewRef]);
  const away = whole.hints.length - shown.hints.length;
  return { ...shown, page, away, dismiss: dismissed.dismiss, restore: dismissed.restore };
}
