// Which names and repeated words in a job ad a resume has: the app's own
// adTerms/matchTerms, so the editor, the CLI and the MCP tool agree. The result
// also says when the list was cut for room (`truncated`, `omitted`) and which
// language the ad was read as.
import { adTermsInfo, matchTerms } from "../dist/model.js";

export function matchAd(resume, adText) {
  const { terms, truncated, omitted, language } = adTermsInfo(adText);
  return { ...matchTerms(terms, resume), truncated, omitted, language };
}
