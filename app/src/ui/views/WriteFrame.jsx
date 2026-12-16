import { useApp } from "../context";
import { sectionsFor } from "../registry";
import { questionFor } from "../write/guidance";
import ViewFrame from "../ViewFrame";

// The frame for the writing screens: the section's question as the heading
// (worded for the audience, write/guidance.js), "2 of 5" and the next
// section's name in the footer. The last section's button is "Finish", which
// opens Look.
export default function WriteFrame({ section, lede, children }) {
  const app = useApp();
  const mode = app.resume.mode;
  const bar = sectionsFor(mode);
  const at = bar.findIndex((s) => s.id === section);
  // A part that has no place on this audience's bar (Projects for a professional) is reached from More, and goes back there.
  const next = at === -1 ? bar[bar.length - 1] : bar[at + 1];
  return (
    <ViewFrame
      title={questionFor(section, mode) || bar[at]?.question || ""}
      lede={lede}
      sheet="writing"
      note={at === -1 ? undefined : `${at + 1} of ${bar.length}`}
      next={next ? { label: next.title, onClick: () => app.go(`write/${next.id}`) } : { label: "Finish", icon: "check", onClick: () => app.go("look") }}
    >
      {children}
    </ViewFrame>
  );
}
