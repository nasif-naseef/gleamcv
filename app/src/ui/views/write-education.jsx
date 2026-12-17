import { useApp } from "../context";
import EntrySection from "../write/EntrySection";
import { guide } from "../write/guidance";
import WriteFrame from "./WriteFrame";

export default function View() {
  const app = useApp();
  return (
    <WriteFrame section="education" lede={guide("education", app.resume.mode).help}>
      <EntrySection section="education" />
    </WriteFrame>
  );
}
