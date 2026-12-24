// Build-time entry only (see scripts/build.js): the parts of the web app's
// model the engine needs, bundled into dist/model.js. The app stays the single
// source of truth for what a valid resume is.
export {
  normalizeResume,
  emptyResume,
  isResumeEmpty,
  isLetterEmpty,
  sectionOrder,
  visibleSections,
  PAGE_OPTIONS,
  ENTRY_SECTIONS,
  TAG_SECTIONS,
  CORE_SECTIONS,
  OPTIONAL_SECTIONS,
  LETTER_FIELDS,
  DEFAULT_FONT,
  FONT_OPTIONS,
  PALETTE_NAMES,
  DEFAULT_PALETTE,
} from "../../app/src/resume/model.js";
// The editor's field labels and hints: pure data, so the format guide uses the
// same words the editor shows.
export { ENTRY_EDITORS, CUSTOM_EDITOR } from "../../app/src/resume/fieldHelp.js";
export { LANGUAGES, strings } from "../../app/src/resume/i18n.js";
export { getMode } from "../../app/src/resume/modes.js";
export { stripInline } from "../../app/src/resume/inlineText.js";
export { bulletLines } from "../../app/src/resume/bullets.js";
// Which entries print and how each is headed (a card typed without a title prints under its company).
export { hasOwnText, headOf, languageHead, present } from "../../app/src/resume/entries.js";
export { BACKUP_FORMAT, LEGACY_BACKUP_FORMATS } from "../../app/src/resume/library.js";
export { MODES } from "../../app/src/resume/modes.js";
export { TEMPLATES, LAYOUT_IDS, MODE_TEMPLATES, getTemplate, inSideColumn } from "../../app/src/resume/templates.js";
export { fromJsonResume, isJsonResume, toJsonResume } from "../../app/src/resume/jsonresume.js";
export { weakColors } from "../../app/src/resume/contrast.js";
export { adTerms, adTermsInfo, matchTerms, nonLatinShare, OTHER_SCRIPT_NOTE, skillsInAd } from "../../app/src/resume/keywords.js";
export {
  STATUSES,
  normalizeJobs,
  APPLICATIONS_FORMAT,
  applicationsFile,
  parseApplications,
  blankJob,
  INTERVIEW_KINDS,
  followUpDue,
  sortByFollowUp,
} from "../../app/src/resume/applications.js";
// Style ideas dealt from a seed, the same hand the editor deals.
export { ASK_AFTER, REGISTERS, applyCard, changeCard, dealStyles, newSeed } from "../../app/src/resume/deal.js";
export { STYLE_KEYS } from "../../app/src/resume/styles.js";
// Reading the backup file back out of a PDF the engine printed (the app's Open file uses it too).
export { SOURCE_NAME, MAX_PDF_BYTES, sourceFromPdf, isPdf } from "../../app/src/resume/pdfSource.js";
// Share links (#r=...): the same pure encoder the editor uses.
export { encodeShare, decodeShare, readShareHash, shareLink, ShareError, SHARE_SAFE_LENGTH, SHARE_MAX_PAYLOAD } from "../../app/src/resume/share.js";
// The resume as plain text and as a Word document (the engine passes in its own docx).
export { shownResume } from "../../app/src/resume/shown.js";
export { toPlainText, resumeDocument } from "../../app/src/resume/plaintext.js";
export { buildDocx, docxBuffer } from "../../app/src/resume/docx.js";
// The check before saving: faults, gentle hints and what is fine (no score). Pure; the editor's
// Check screen, the command line and both MCP servers all run this one.
export { check, checkText } from "../../app/src/resume/check.js";
export { LOOKS } from "../../app/src/looks/index.js";
// Fit to page's steps, shared with the editor so both fit the same way.
export { fitSteps, sizeAllowed } from "../../app/src/looks/steps.js";
export { PAGE_SETTINGS } from "../../app/src/resume/settings.js";
export { FITS } from "../../app/src/looks/parts.js";
