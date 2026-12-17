import { useApp } from "../context";
import { Area, Button, Field, Subheading } from "../controls";
import { todayLong } from "../../component/preview/CoverLetter";
import { strings } from "../../resume/i18n";
import AskAi from "../write/AskAi";
import Examples from "../write/Examples";
import { guide } from "../write/guidance";
import "../write/write.css";
import ViewFrame from "../ViewFrame";

// The cover letter: its own words here, its page on the right. Name, contacts, colours and
// template come from the resume, so the two match when they are sent together.
export default function View() {
  const app = useApp();
  const { resume } = app;
  const { letter } = resume;
  const t = strings(resume.theme.language);
  const g = guide("letter", resume.mode);
  const set = (key) => (value) => app.setLetter(key, value);
  const name = resume.info.name.trim();

  return (
    <ViewFrame
      title="Write a cover letter"
      lede="Your name, contacts and colours come from the resume, so the two match when you send them together."
      dock={false}
      note={<Button variant="quiet" onClick={() => app.go("write")} aria-label="Back to my resume">Back</Button>}
      next={{ label: "Save letter as PDF", icon: "save", onClick: app.print, disabled: app.empty }}
    >
      <div className="about-group">
        <Field label="Date" hint="Leave it empty to print today's date." placeholder={todayLong(resume.theme.language)} value={letter.date} onChange={set("date")} />

        <Subheading>Who is it to?</Subheading>
        <Field label="Recipient" placeholder="Alex Morgan, Hiring Manager" value={letter.recipient} onChange={set("recipient")} />
        <Field label="Company" placeholder="Acme" value={letter.company} onChange={set("company")} />
        <Area label="Address" formatting={false} className="short" rows={2} placeholder={"1 Market Street\nSpringfield"} value={letter.address} onChange={set("address")} />

        <Subheading>What do you want to say?</Subheading>
        <Field label="Greeting" placeholder={t.greeting} value={letter.greeting} onChange={set("greeting")} />
        <Area label="Letter" rows={10} hint={g.help} placeholder={"I'm applying for the Senior Engineer role.\n\nAt my last job I..."} value={letter.body} onChange={set("body")} />
        <Examples examples={g.examples} />
        <AskAi kind="letter" data={letter} />
        <Field label="Sign-off" hint={name ? `Your name, ${name}, is printed under it.` : "Your name from About you is printed under it."} placeholder={t.closing} value={letter.closing} onChange={set("closing")} />

      </div>
    </ViewFrame>
  );
}
