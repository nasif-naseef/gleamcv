import "../../fonts/rtl.css";
import "../../fonts/looks.css";
import "../resumestyling.css";
import "../../looks/parts.css";
import ContactList from "./ContactList";
import NameText from "./NameText";
import { getMode } from "../../resume/modes";
import { getTemplate } from "../../resume/templates";
import { renderInline } from "../../resume/inline";
import { TEXT_SIZE } from "./ResumePreview";
import Typed, { RtlPage } from "./Typed";
import { direction, strings } from "../../resume/i18n";
import { fontStack } from "../../resume/model";
import { lookRoot } from "../../looks/attrs";
import { scopeFinish } from "../../looks/scope";

export const todayLong = (lang) =>
  new Date().toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" });

// The printable cover letter, in the resume's template, colours and font. Empty
// greeting and sign-off fall back to the usual ones once there's a body, so a
// letter is never printed without them.
function CoverLetter({ resume, ref }) {
  const { info, theme, letter } = resume;
  const mode = getMode(resume.mode);
  const template = getTemplate(resume);
  const t = strings(theme.language);
  const paragraphs = letter.body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const hasBody = paragraphs.length > 0;
  const root = lookRoot(template, theme, info.name, { letter: true });
  const finish = template.look ? scopeFinish(template.look.id, template.look.css) : "";
  const to = [letter.recipient, letter.company, letter.address].map((v) => v.trim()).filter(Boolean);

  return (
    <div
      className={`resume resume--${template.base}${root.className} letter`}
      lang={theme.language}
      dir={direction(theme.language)}
      data-align={theme.align}
      data-margins={theme.margins}
      data-spacing={theme.spacing}
      {...root.attrs}
      ref={ref}
      style={{
        "--r-primary": theme.primary,
        "--r-secondary": theme.secondary,
        fontFamily: fontStack(theme.fontFamily, theme.language),
        ...root.vars,
      }}
    >
      {finish && <style>{finish}</style>}
      <RtlPage value={direction(theme.language) === "rtl"}><div className="r-zoom" style={{ zoom: TEXT_SIZE[theme.size] ?? 1 }}>
        {(info.name || info.subtitle) && (
          <header>
            <div className="r-header">
              <div className="r-ident">
                {info.name && (
                  <h1 className="r-name">
                    <NameText name={info.name} />
                  </h1>
                )}
                {info.subtitle && (
                  <p className="r-role">
                    <Typed>{info.subtitle}</Typed>
                  </p>
                )}
              </div>
            </div>
          </header>
        )}
        <ContactList info={info} lead={mode.id === "developer" ? "github" : null} />

        <div className="l-body">
          <p className="l-date">{letter.date.trim() || todayLong(theme.language)}</p>
          {to.length > 0 && (
            <address className="l-to">
              {to.map((line, i) => (
                <span key={i}>{line}</span>
              ))}
            </address>
          )}
          {(hasBody || letter.greeting) && <p className="l-greeting">{letter.greeting.trim() || t.greeting}</p>}
          {paragraphs.map((p, i) => (
            <p key={i} className="l-para">
              <Typed>{renderInline(p)}</Typed>
            </p>
          ))}
          {(hasBody || letter.closing) && (
            <div className="l-sign">
              <p>{letter.closing.trim() || t.closing}</p>
              {info.name && <p className="l-signature">{info.name}</p>}
            </div>
          )}
        </div>
      </div></RtlPage>
    </div>
  );
}

export default CoverLetter;
