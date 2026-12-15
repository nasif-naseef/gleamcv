// shortlist-resume as a library: the same operations the CLI runs.
export { parseResumeText, readResumeFile, readResumeSource, validateFile, changes, exportJsonResume, ResumeFileError } from "./resume-file.js";
export { pages, render, RenderError } from "./render.js";
export { fit, fitFile, normPages } from "./fit.js";
export { extractText, countPdfPages, listFonts } from "./text.js";
export { exportAs, exportTo, EXPORT_FORMATS } from "./export.js";
export { openInEditor } from "./open.js";
export { launchBrowser, NoBrowserError } from "./browser.js";
export { formatGuide, describeFormat } from "./format.js";
export { exampleText, EXAMPLE_MODES } from "./examples.js";
export { createMcpServer } from "./mcp.js";
export { atsCheck, analyze, expectedContent } from "./ats.js";
export { doctor } from "./doctor.js";
export { compareContent, compareFiles, contentOf, readContent, resumeLines, CompareError } from "./compare.js";
export { saveResume, patchResume, tailorResume, listVersions, restoreVersion, trackApplication, listApplications, workspaceStatus, templateList, WorkspaceError } from "./workspace.js";
export { REGISTER_IDS, applyStyle, applyStyleFile, deal } from "./styles.js";
export { attachSource, backupText, sourceFromPdf, SOURCE_NAME } from "./source.js";
export { shareLinkFor, shareFile, SHARE_BASE } from "./share.js";
