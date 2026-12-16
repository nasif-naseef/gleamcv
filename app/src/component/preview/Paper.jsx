import { createContext, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { PAPERS, PRINT_MARGIN_MM } from "../../resume/paper";

// The sheet at 96dpi (paper.js: A4 794 x 1122.5px, Letter 816 x 1056px). These
// match pageStyle() and the print rules in resumestyling.css, so the break
// markers land where the printed pages break. Heights stay exact: a rounded
// 1123 drifts across a boundary.
const MM = 96 / 25.4;
const PRINT_MARGIN = PRINT_MARGIN_MM * MM; // 12mm top and bottom (45.35px)
const CONTENT_TOP = 48; // .resume padding-top on screen (3px + the 12mm margin in print)
// Content per page: 1031.8px on A4, 965.3px on Letter.
export const pageContent = (paper = PAPERS.a4) => paper.height - 2 * PRINT_MARGIN;
// The printer rounds a page's content height up to a whole pixel (A4 1031.81 becomes 1032, Letter
// 965.29 becomes 966; found by printing rows of 1px), so the measuring box is that tall. At the
// plain height a section that just fits in print was counted a page too long.
export const printContent = (paper = PAPERS.a4) => Math.ceil(pageContent(paper));
export const PAGE_WIDTH = PAPERS.a4.width;
export const PAGE_CONTENT = pageContent(PAPERS.a4);

// How many pages the resume has and how tall they are, for a page body that fills its pages (looks/parts/
// bodies.css, tint). ResumePreview puts them on its own root, not on the sheet: react-to-print prints the root alone.
// `content` is one printed page's height, `sheet` the sheet's on screen. Null outside a Paper.
export const PageContext = createContext(null);
export const usePage = () => useContext(PageContext);

// How long typing must pause before the pages are measured again.
export const MEASURE_DELAY = 150;

// Leaf elements used to find where each page starts.
const LEAVES = "h1, h2, h3, p, li, .r-dates, img";

export function pageCount(contentHeight, paper = PAPERS.a4) {
  return Math.max(1, Math.ceil(contentHeight / pageContent(paper)));
}

// Paginate the way the printer will, by letting the browser do it. A hidden
// clone of the resume is laid out in a multi-column box whose columns are
// exactly one printed page of content tall. Column fragmentation uses the same
// engine as print, so break-inside / break-after and two-column grids break
// in the same places they will in the PDF. Each overflow column is a page.
// Returns the page count and, for each later page, where on the screen sheet
// it starts (px from the top of the content).
export function paginate(measure, resume, paper = PAPERS.a4) {
  const width = paper.width;
  const content = pageContent(paper);
  measure.replaceChildren(resume.cloneNode(true));
  const clone = measure.firstChild;
  clone.classList.add("is-measuring");
  // The faint example (ui/write/example.js) is not the person's page: it adds no length.
  clone.querySelectorAll("[data-sample]").forEach((el) => (el.style.display = "none"));
  const pages = Math.max(1, Math.round(measure.scrollWidth / width));
  if (pages === 1) return { pages, breaks: [] };

  const box = measure.getBoundingClientRect();
  const sheetBox = resume.getBoundingClientRect();
  const scale = resume.offsetHeight ? sheetBox.height / resume.offsetHeight : 1;
  const padTop = parseFloat(getComputedStyle(resume).paddingTop) || 0;
  const originals = resume.querySelectorAll(LEAVES);
  const starts = Array(pages - 1).fill(Infinity);
  clone.querySelectorAll(LEAVES).forEach((el, i) => {
    const first = el.getClientRects()[0];
    const original = originals[i];
    if (!first || !original) return;
    const page = Math.floor((first.left - box.left + 1) / width);
    if (page < 1 || page >= pages) return;
    const y = (original.getBoundingClientRect().top - sheetBox.top) / scale - padTop;
    starts[page - 1] = Math.min(starts[page - 1], y);
  });
  const breaks = starts.map((y, i) => (Number.isFinite(y) ? y : (i + 1) * content));
  measure.replaceChildren();
  return { pages, breaks };
}

// Lays the resume out at the paper's real width and scales it to fit the pane,
// so the preview always matches what prints. Reports the page count.
function Paper({ children, onPages, paper = PAPERS.a4 }) {
  const frameRef = useRef(null);
  const sheetRef = useRef(null);
  const measureRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState();
  const [layout, setLayout] = useState({ pages: 1, breaks: [] });
  const pages = layout.pages;

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const sheet = sheetRef.current;
    const measure = measureRef.current;
    if (!frame || !sheet || !measure || typeof ResizeObserver === "undefined") return;
    const update = () => {
      const s = Math.min(1, frame.clientWidth / paper.width);
      const resume = sheet.querySelector(".resume");
      setScale(s);
      setHeight(sheet.offsetHeight * s);
      if (resume) {
        const next = paginate(measure, resume, paper);
        setLayout((prev) =>
          prev.pages === next.pages && prev.breaks.join() === next.breaks.join() ? prev : next
        );
      }
    };
    // Measuring clones the whole resume, so while someone types it waits for a pause
    // (data-measuring on the frame says one is pending). A resized pane or a loaded font
    // measures at once.
    let frameId = 0;
    let timer = 0;
    const now = () => {
      clearTimeout(timer);
      timer = 0;
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(() => {
        update();
        if (!timer) frame.removeAttribute("data-measuring");
      });
    };
    const later = () => {
      clearTimeout(timer);
      frame.setAttribute("data-measuring", "");
      timer = setTimeout(now, MEASURE_DELAY);
    };
    const ro = new ResizeObserver((entries) => (entries.some((e) => e.target === frame) ? now() : later()));
    ro.observe(frame);
    ro.observe(sheet);
    const resume = sheet.querySelector(".resume");
    if (resume) ro.observe(resume);
    // Content can change without changing the height (a reorder, a new font).
    const mo = new MutationObserver(later);
    if (resume) mo.observe(resume, { subtree: true, childList: true, characterData: true, attributes: true });
    // Web fonts change line wrapping once they arrive.
    document.fonts?.ready.then(now);
    update();
    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(timer);
      ro.disconnect();
      mo.disconnect();
    };
  }, [paper]);

  useLayoutEffect(() => {
    onPages?.(pages);
  }, [pages, onPages]);

  const content = pageContent(paper);
  // --page-w and --page-h size the frame, the sheet and the measuring box (ui/paper.css).
  const size = { "--page-w": `${paper.width}px`, "--page-h": `${paper.height}px` };
  const sheetHeight = pages > 1 ? CONTENT_TOP + pages * content + PRINT_MARGIN : paper.height;
  const pageInfo = useMemo(() => ({ pages, content, sheet: sheetHeight }), [pages, content, sheetHeight]);
  return (
    <div className="paper-frame" ref={frameRef} style={{ height, ...size }} data-pages={pages}>
      <div
        className="sheet"
        ref={sheetRef}
        data-paper={paper.id}
        style={{
          ...size,
          transform: scale < 1 ? `scale(${scale})` : undefined,
          minHeight: pages > 1 ? CONTENT_TOP + pages * content + PRINT_MARGIN : undefined,
        }}
      >
        <PageContext.Provider value={pageInfo}>{children}</PageContext.Provider>
        {layout.breaks.map((top, i) => (
          <div key={i} className="page-break" style={{ top: CONTENT_TOP + top }} aria-hidden="true">
            <span>Page {i + 2}</span>
          </div>
        ))}
      </div>
      <div className="page-measure-box" aria-hidden="true" inert>
        <div className="page-measure" ref={measureRef} style={{ height: printContent(paper), columnWidth: paper.width }} />
      </div>
    </div>
  );
}

export default Paper;
