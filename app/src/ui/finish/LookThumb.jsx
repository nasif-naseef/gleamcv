import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import ResumePreview from "../../component/preview/ResumePreview";
import { paperFor } from "../../resume/paper";
import { restyle } from "../../resume/styles";

// Drawing 108 live pages would freeze the panel, so a picture is drawn only when it is near the
// view, and once drawn its markup is kept (by what it shows) and put back as plain HTML when it
// scrolls into view again: no second render. Far from the view it is an empty sheet.
const cache = new Map();
const LIMIT = 400;
export const clearThumbCache = () => cache.clear();

let drawn = 0; // how many pictures were drawn by React (read by the tests)
export const drawnCount = () => drawn;

function remember(key, html) {
  cache.delete(key);
  cache.set(key, html);
  if (cache.size > LIMIT) cache.delete(cache.keys().next().value);
}

// `content` is a string that changes when the words or the page options do (the grid computes it
// once); the picture's key adds the template and what the person changed in it.
function useNear(ref) {
  const [near, setNear] = useState(() => typeof IntersectionObserver === "undefined");
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    // The panel scrolls, not the page, so the margin only counts when the panel is the root.
    const root = el.closest(".look-box, .panel-scroll");
    const io = new IntersectionObserver((entries) => setNear(entries.at(-1).isIntersecting), { root, rootMargin: "500px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return near;
}

function Picture({ resume, template, cacheKey }) {
  const host = useRef(null);
  const html = cache.get(cacheKey);
  useLayoutEffect(() => {
    if (!html && host.current) remember(cacheKey, host.current.innerHTML);
  }, [html, cacheKey]);
  if (html) return <span ref={host} dangerouslySetInnerHTML={{ __html: html }} />;
  drawn += 1;
  const shown = restyle({ ...resume, theme: { ...resume.theme, template } });
  return (
    <span ref={host}>
      <ResumePreview resume={shown} />
    </span>
  );
}

// A miniature of the first page, shrunk from the real layout (`--thumb` is its width in px, set on
// the grid). It is a picture: inert, and the card's own name says what it is.
const LookThumb = memo(function LookThumb({ resume, template, content }) {
  const ref = useRef(null);
  const near = useNear(ref);
  const paper = paperFor(resume);
  const mine = restyle({ ...resume, theme: { ...resume.theme, template } }).theme;
  const cacheKey = `${template}|${paper.id}|${content}|${JSON.stringify([mine.primary, mine.secondary, mine.fontFamily, mine.size, mine.spacing, mine.margins, mine.align, mine.photo, mine.language])}`;
  return (
    <span className="look-thumb" aria-hidden="true" inert ref={ref} style={{ "--page-w": paper.width, "--page-h": paper.height }}>
      <span className="look-thumb-sheet">{near && <Picture resume={resume} template={template} cacheKey={cacheKey} />}</span>
    </span>
  );
});
export default LookThumb;
