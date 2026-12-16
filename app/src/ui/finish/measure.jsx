import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import ResumePreview from "../../component/preview/ResumePreview";
import { paginate, printContent } from "../../component/preview/Paper";
import { paperFor } from "../../resume/paper";

// How a resume lays out, counted the way the preview counts it (it is drawn off screen on the same
// sheet and cut into pages by the same function): { pages, lines }, where `lines` is how many
// lines of text sit on the last page when there is more than one. Needs a browser.
export async function measureLayout(resume) {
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
    const { pages, breaks } = paginate(measure, content, paper);
    if (pages === 1) return { pages, lines: 0 };
    const leaves = [...content.querySelectorAll("li, p")];
    const top = content.getBoundingClientRect().top + (parseFloat(getComputedStyle(content).paddingTop) || 0);
    const bottom = Math.max(...leaves.map((el) => el.getBoundingClientRect().bottom), top) - top;
    const line = parseFloat(getComputedStyle(leaves.at(-1) ?? content).lineHeight) || 20;
    return { pages, lines: Math.max(1, Math.round((bottom - (breaks.at(-1) ?? 0)) / line)) };
  } finally {
    root.unmount();
    host.remove();
  }
}
export const measurePages = async (resume) => (await measureLayout(resume)).pages;
