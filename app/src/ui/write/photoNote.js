// A short note under the photo button: when to leave a photo off, worded for the reader's region.
// Every claim below has an official source, and a region with no official source gets the plain
// wording. (The audit asked for the United Kingdom and Canada too; no official page was found
// that says what employers there expect, so they get the plain wording, not a claim.)
//
// - United States: the Equal Employment Opportunity Commission says "employers should not ask for a
//   photograph of an applicant" (https://www.eeoc.gov/prohibited-employment-policiespractices,
//   read 2026-12-16). That is about what employers may ask, not a rule for applicants, so the note
//   says "told not to ask", and the choice stays the person's.
// - Germany: the federal anti-discrimination agency (Antidiskriminierungsstelle des Bundes) describes
//   applications without a photo, name or date of birth as the way to keep a selection fair, and its
//   guide "Fair in den Job!" lists the photo among the details to leave out
//   (https://www.antidiskriminierungsstelle.de/SharedDocs/downloads/DE/publikationen/Leitfaeden/leitfaden_fair_in_den_job.pdf,
//   and the FAQ on anonymised applications, read 2026-12-16). It does not forbid a photo.
//
// Not said here, on purpose: that applicant tracking systems cannot read a resume with a photo. Our
// page keeps its text readable with a photo (the engine's ats-check finds nothing to fix), so that
// would be a claim the product cannot back.

const BASE = "Cropped to a square and shrunk before it is saved on this device.";

const NOTES = {
  US: "In the United States, employers are told not to ask for a photo, so most people leave it off.",
  DE: "In Germany a photo is your choice. The federal anti-discrimination agency suggests applications without one.",
};
const PLAIN = "A photo is your choice, and customs differ by country. If you are not sure, leave it off.";

// The two-letter region from a language tag: "en-US" is "US". Null when it has none.
export function regionOfTag(tag) {
  try {
    return new Intl.Locale(tag).region ?? null;
  } catch {
    return null;
  }
}

// The first region the browser's language list names.
export function browserRegion(languages = typeof navigator === "undefined" ? [] : (navigator.languages ?? [navigator.language])) {
  for (const tag of languages ?? []) {
    const region = tag && regionOfTag(tag);
    if (region) return region;
  }
  return null;
}

export const photoNote = (region = browserRegion()) => ({ when: NOTES[region] ?? PLAIN, how: BASE });
