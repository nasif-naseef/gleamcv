import { useApp } from "../context";
import EntrySection from "../write/EntrySection";
import { guide } from "../write/guidance";
import WriteFrame from "./WriteFrame";

// Projects have a place of their own on the bar for students and for tech; everyone else finds them in More.
export default function View() {
  const app = useApp();
  return (
    <WriteFrame section="projects" lede={guide("projects", app.resume.mode).help}>
      <EntrySection section="projects" />
    </WriteFrame>
  );
}
