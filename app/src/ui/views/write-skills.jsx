import { useApp } from "../context";
import AskAi from "../write/AskAi";
import Tags from "../write/Tags";
import { guide } from "../write/guidance";
import WriteFrame from "./WriteFrame";

export default function View() {
  const app = useApp();
  const g = guide("skills", app.resume.mode);
  return (
    <WriteFrame section="skills" lede={g.help}>
      <Tags section="skills" label="Add a skill" placeholder={g.placeholder} hint="Press Enter after each one. Commas work too." empty="Nothing here yet. Start with the one you use most." />
      <AskAi kind="skills" data={{ skills: app.resume.skills }} />
    </WriteFrame>
  );
}
