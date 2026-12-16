import { useApp } from "../context";
import { Area, Field, Subheading, TwoUp } from "../controls";
import AskAi from "../write/AskAi";
import Examples from "../write/Examples";
import Photo from "../write/Photo";
import { guide } from "../write/guidance";
import "../write/write.css";
import WriteFrame from "./WriteFrame";

// About you: name, what you do, summary, contacts, links, photo. One question at the top.
export default function View() {
  const app = useApp();
  const { info } = app.resume;
  const mode = app.resume.mode;
  const lead = guide("about", mode);
  const summary = guide("summary", mode);
  const set = (key) => (value) => app.setInfo(key, value);

  return (
    <WriteFrame section="about" lede={lead.help}>
      <div className="about-group">
        <TwoUp>
          <Field label="Your name" placeholder="Maya Okafor" value={info.name} onChange={set("name")} autoComplete="name" data-field="name" />
          <Field label="What do you do?" placeholder="Product Manager" value={info.subtitle} onChange={set("subtitle")} autoComplete="organization-title" data-field="subtitle" />
        </TwoUp>
        <Area label="Summary" hint={summary.help} placeholder="Two or three sentences about you and what you want next." value={info.userdesc} onChange={set("userdesc")} data-field="userdesc" />
        <Examples examples={summary.examples} />
        <AskAi kind="summary" data={info} />

        <Subheading>How can people reach you?</Subheading>
        <Field label="Email" type="email" placeholder="maya@example.com" value={info.email} onChange={set("email")} autoComplete="email" />
        <TwoUp>
          <Field label="Phone" type="tel" placeholder="+44 20 7946 0000" value={info.contact} onChange={set("contact")} autoComplete="tel" />
          <Field label="Where are you based?" placeholder="London, UK" value={info.address} onChange={set("address")} autoComplete="address-level2" />
        </TwoUp>

        <Subheading>Links</Subheading>
        <fieldset className="about-links">
          <legend className="visually-hidden">Links</legend>
          <Field label="GitHub" type="url" placeholder="github.com/you" value={info.github} onChange={set("github")} />
          <Field label="LinkedIn" type="url" placeholder="linkedin.com/in/you" value={info.linkedin} onChange={set("linkedin")} />
          <Field label="Website" type="url" placeholder="you.dev" value={info.portfolio} onChange={set("portfolio")} />
        </fieldset>

        <Photo value={info.photourl} onChange={set("photourl")} />
      </div>
    </WriteFrame>
  );
}
