import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import ResumePreview from "../component/preview/ResumePreview";
import { paginate, printContent } from "../component/preview/Paper";
import { paperFor } from "../resume/paper";

// How many printed pages a resume takes, counted the way the preview counts them: it is drawn
// off screen, on the same sheet, and paginated by the same function. Needs a browser.
export async function measurePages(resume) {
  const paper = paperFor(resume);
  const size = `--page-w: ${paper.width}px; --page-h: ${paper.height}px`;
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.setAttribute("inert", "");
  host.style.cssText = `position: fixed; inset-block-start: 0; inset-inline-start: -100000px; inline-size: ${paper.width}px; pointer-events: none;`;
  host.innerHTML = `<div class="paper-frame" style="${size}"><div class="sheet" data-paper="${paper.id}" style="${size}"></div>` +
    `<div class="page-measure-box"><div class="page-measure" style="${size}"></div></div></div>`;
  document.body.append(host);
  const sheet = host.querySelector(".sheet");
  const measure = host.querySelector(".page-measure");
  const root = createRoot(sheet);
  try {
    flushSync(() => root.render(<ResumePreview resume={resume} />));
    host.getBoundingClientRect(); // lays the page out, which starts any font it needs loading
    await document.fonts.ready;
    const content = sheet.querySelector(".resume");
    measure.style.height = `${printContent(paper)}px`;
    measure.style.columnWidth = `${paper.width}px`;
    return paginate(measure, content, paper).pages;
  } finally {
    root.unmount();
    host.remove();
  }
}
