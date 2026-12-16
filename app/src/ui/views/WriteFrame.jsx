import { useApp } from "../context";
import { SECTIONS, sectionIndex } from "../registry";
import ViewFrame from "../ViewFrame";

// The frame for the five writing screens: the section's question as the
// heading, "2 of 5" and the next section's name in the footer. The last
// section's button is "Finish", which opens Look.
export default function WriteFrame({ section, children }) {
  const app = useApp();
  const at = sectionIndex(section);
  const next = SECTIONS[at + 1];
  return (
    <ViewFrame
      title={SECTIONS[at].question}
      note={`${at + 1} of ${SECTIONS.length}`}
      next={next ? { label: next.title, onClick: () => app.go(`write/${next.id}`) } : { label: "Finish", icon: "check", onClick: () => app.go("look") }}
    >
      {children}
    </ViewFrame>
  );
}
