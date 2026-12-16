// Which names and repeated words in a job ad a resume has: the app's own
// adTerms/matchTerms, so the editor, the CLI and the MCP tool agree. The result
// also says when the list was cut for room (`truncated`, `omitted`), which
// language the ad was read as, and, for an ad mostly in another script, what
// could not be read (`note`) and the resume's own skills the ad mentions.
import { adTermsInfo, matchTerms, nonLatinShare, OTHER_SCRIPT_NOTE, skillsInAd } from "../dist/model.js";

export function matchAd(resume, adText) {
  const { terms, truncated, omitted, language } = adTermsInfo(adText);
  const other = nonLatinShare(adText) >= 0.3;
  const known = new Set(terms.map((t) => t.term.toLowerCase()));
  const extra = other ? skillsInAd(adText, resume).filter((t) => !known.has(t.term.toLowerCase())) : [];
  return { ...matchTerms([...terms, ...extra], resume), truncated, omitted, language, ...(other ? { note: OTHER_SCRIPT_NOTE } : {}) };
}
