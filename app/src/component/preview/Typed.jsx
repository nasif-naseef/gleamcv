import { createContext, useContext } from "react";

// Is the printed page right to left? Set by ResumePreview and CoverLetter.
export const RtlPage = createContext(false);

// Text the person typed, on the printed page. On a right-to-left page it sits
// in .r-text, which takes its own direction from its first letter
// (resumestyling.css), so an English line keeps its full stop at its end; on
// a left-to-right page it prints bare, exactly as before.
function Typed({ children }) {
  return useContext(RtlPage) ? <span className="r-text">{children}</span> : children;
}

export default Typed;
