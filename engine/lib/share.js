// A share link for a resume: the resume packed into the URL fragment (#r=...)
// of the Shortlist website, so it is never sent to a server. Same encoder as
// the editor's "Share by link" (app/src/resume/share.js, bundled in dist/).
import { SHARE_SAFE_LENGTH, encodeShare, shareLink } from "../dist/model.js";
import { parseResumeText, readResumeFile } from "./resume-file.js";

export const SHARE_BASE = "https://nasif-naseef.github.io/shortlist-resume/";

export const SHARE_NOTE =
  "Anyone with the link can read the whole resume. Nothing is uploaded: the resume is in the link's # part, which browsers don't send to servers. Opening it shows a read-only page with Print and 'Make a copy to edit'.";

// `source` is a parsed resume file object; returns { url, length, safe, photo, note }.
export async function shareLinkFor(source, { photo = false, base = SHARE_BASE } = {}) {
  const { resume, name } = parseResumeText(JSON.stringify(source));
  return linkFrom(resume, name, { photo, base });
}

export async function shareFile(path, options = {}) {
  const { resume, name } = await readResumeFile(path);
  return linkFrom(resume, name, options);
}

async function linkFrom(resume, name, { photo = false, base = SHARE_BASE } = {}) {
  const url = shareLink(base, await encodeShare({ resume, name }, { photo }));
  const safe = url.length <= SHARE_SAFE_LENGTH;
  const warning = safe
    ? undefined
    : `The link is ${url.length} characters, over the ${SHARE_SAFE_LENGTH} that chat apps and mail reliably keep.${photo ? " Try it without the photo." : " Send the resume file instead."}`;
  return { url, length: url.length, safe, photo: photo && Boolean(resume.info.photourl), note: SHARE_NOTE, ...(warning && { warning }) };
}
