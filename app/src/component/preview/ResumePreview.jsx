import "../../fonts/rtl.css";
import "../../fonts/looks.css";
import "../resumestyling.css";
import "../../looks/parts.css";
import ContactList from "./ContactList";
import NameText from "./NameText";
import PreviewSection from "./PreviewSection";
import EntryItem from "./EntryItem";
import { getMode } from "../../resume/modes";
import { getTemplate, inSideColumn } from "../../resume/templates";
import { fontStack, hasText, isCustom, startsNewPage, visibleSections } from "../../resume/model";
import { renderInline } from "../../resume/inline";
import { hasOwnText, headOf, languageHead, present } from "../../resume/entries";
import { scriptLang } from "../../resume/scriptLang";
import Typed, { RtlPage } from "./Typed";
import { pageContent, usePage } from "./Paper";
import { paperFor } from "../../resume/paper";
import { direction, strings } from "../../resume/i18n";
import { lookRoot } from "../../looks/attrs";
import { headInMain, pageRule } from "../../looks/parts";
import { scopeFinish } from "../../looks/scope";

// The page's lang: its language setting, unless the person wrote in a script that setting does not
// cover (the mark picks the letterforms: Chinese text marked English prints with Japanese ones).
// Right-to-left pages keep their own.
const pageLang = (resume) => {
  const { language } = resume.theme;
  if (direction(language) === "rtl") return language;
  const { info } = resume;
  return scriptLang([info.name, info.subtitle, info.userdesc, ...(resume.experience ?? []).flatMap((e) => [e.postname, e.company, e.expdesc])]) ?? language;
};

// A name in another script than the page (Chinese name on an English page) carries its own mark,
// so it prints with its own letterforms.
const nameLang = (name, page) => {
  const own = scriptLang([name]);
  return own && own !== page ? own : undefined;
};

export const TEXT_SIZE = { small: 0.93, medium: 1, large: 1.07 };

// Each section knows how to render itself; the audience mode decides the order
// and columns, and the page language its heading (i18n.js).
const SECTIONS = {
  experience: {
    items: (r) => r.experience.filter(hasText),
    // Earlier roles at the same company print as their own items, each with
    // the company, so a parser ties every role to its employer; .r-earlier only
    // tucks them under the latest one visually.
    render: (e, i, t) => [
      ...(hasOwnText(e) ? [headOf(e, "experience")] : []).map((h) => (
        <EntryItem key={i} title={h.title} org={h.org} from={e.from} to={t.end(e.to)} desc={e.expdesc} bullets />
      )),
      ...present(e.roles).map((r, k) => {
        const h = headOf({ ...r, company: e.company }, "experience");
        return <EntryItem key={`${i}-${k}`} className="r-earlier" title={h.title} org={h.org} from={r.from} to={t.end(r.to)} desc={r.expdesc} bullets />;
      }),
    ],
  },
  education: {
    items: (r) => present(r.education),
    render: (e, i, t) => {
      const h = headOf(e, "education");
      return <EntryItem key={i} title={h.title} org={h.org} from={e.from} to={t.end(e.to)} desc={e.ach} bullets />;
    },
  },
  projects: {
    items: (r) => present(r.projects),
    render: (p, i, t) => <EntryItem key={i} title={p.name} link={p.link} metaLabel={t.builtWith} meta={p.tech} desc={p.desc} />,
  },
  certificates: {
    items: (r) => present(r.certificates),
    render: (c, i, t) => <EntryItem key={i} title={c.name} link={c.link} metaLabel={t.issuedBy} meta={c.certified} desc={c.desc} />,
  },
  volunteering: {
    items: (r) => present(r.volunteering),
    render: (v, i, t) => {
      const h = headOf(v, "volunteering");
      return <EntryItem key={i} title={h.title} org={h.org} from={v.from} to={t.end(v.to)} desc={v.desc} bullets />;
    },
  },
  languages: {
    items: (r) => present(r.languages),
    // A compact list: "Spanish  Fluent".
    wrap: (children) => <ul className="r-langs">{children}</ul>,
    render: (l, i, t) => {
      const h = languageHead(l, t);
      return (
        <li key={i}>
          <span className="r-lang">{h.title}</span>
          {h.org && <span className="r-level">{h.org}</span>}
        </li>
      );
    },
  },
  references: {
    items: (r) => present(r.references),
    wrap: (children) => <div className="r-refs">{children}</div>,
    render: (ref, i) => {
      const h = headOf(ref, "references");
      return (
        <article key={i} className="r-ref">
          <h3 className="r-item-title">{h.title}</h3>
          {h.org && <p className="r-org">{h.org}</p>}
          {(ref.email || ref.phone) && (
            <p className="r-meta">
              {ref.email && <a href={`mailto:${ref.email.trim()}`}>{ref.email}</a>}
              {ref.email && ref.phone && " · "}
              {ref.phone}
            </p>
          )}
        </article>
      );
    },
  },
  skills: { items: (r) => r.skills, tags: true },
  interests: { items: (r) => r.interests, tags: true },
  achievements: {
    items: (r) => r.achievements,
    list: true,
  },
};

// A section the user named. Without a name it still prints, as "Other".
function customSection(resume, id, t) {
  const section = resume.custom.find((c) => c.id === id);
  return {
    title: section?.title.trim() || t.other,
    items: () => present(section?.entries),
    render: (e, i, tr) => {
      const h = headOf(e, "custom");
      return <EntryItem key={i} title={h.title} org={h.org} from={e.from} to={tr.end(e.to)} desc={e.desc} bullets />;
    },
  };
}

function Section({ id, resume, t, newPage }) {
  const def = isCustom(id) ? customSection(resume, id, t) : SECTIONS[id];
  const items = def.items(resume);
  const render = (item, i) => def.render(item, i, t);
  return (
    <PreviewSection title={isCustom(id) ? def.title : t[id]} show={items.length > 0} newPage={newPage}>
      {def.tags ? (
        <ul className="r-skills">
          {items.map((skill, i) => (
            <li key={i} className="r-skill">
              <Typed>{skill}</Typed>
            </li>
          ))}
        </ul>
      ) : def.list ? (
        <ul className="r-achievements">
          {items.map((a, i) => (
            <li key={i}>
              <span className="r-bm" aria-hidden="true">•</span>
              <Typed>{renderInline(a)}</Typed>
            </li>
          ))}
        </ul>
      ) : def.wrap ? (
        def.wrap(items.map(render))
      ) : (
        <div className="r-items">{items.map(render)}</div>
      )}
    </PreviewSection>
  );
}

// The printable resume. `ref` points at the root element for react-to-print.
function ResumePreview({ resume, ref }) {
  const { info, theme } = resume;
  const mode = getMode(resume.mode);
  const t = strings(theme.language);
  const photo = theme.photo !== "hidden" && info.photourl;
  const hasHeader = info.name || info.subtitle || info.userdesc || photo;
  const template = getTemplate(resume);
  const twoCol = template.layout === "two-column";
  const order = visibleSections(resume, mode);
  const main = order.filter((id) => !inSideColumn(template, id));
  const side = order.filter((id) => inSideColumn(template, id));
  const root = lookRoot(template, theme, info.name);
  const look = template.look;
  const finish = look ? scopeFinish(look.id, look.css) : "";
  const zoom = TEXT_SIZE[theme.size] ?? 1;
  // A template that fills its pages needs their count and height (outside a Paper, one page of this paper).
  const paper = paperFor(resume);
  const inPaper = usePage();
  const sizes = inPaper ?? { pages: 1, content: pageContent(paper), sheet: paper.height };
  // The first page's margin is for the page that prints, not for a small picture of it: an @page rule is global.
  const page = look && inPaper ? pageRule(look) : "";

  // The head: name, role, photo and summary, then the contacts. A template
  // whose side column starts at the top keeps the head inside the main column.
  const head = (
    <>
      {hasHeader && (
        <header>
          <div className="r-header">
            <div className="r-ident">
              {info.name && (
                <h1 className="r-name" lang={nameLang(info.name, pageLang(resume))}>
                  <NameText name={info.name} />
                </h1>
              )}
              {info.subtitle && (
                <p className="r-role">
                  <Typed>{info.subtitle}</Typed>
                </p>
              )}
            </div>
            {photo && <img className="r-photo" src={info.photourl} alt="" />}
          </div>
          {info.userdesc && (
            <p className="r-summary">
              <Typed>{renderInline(info.userdesc)}</Typed>
            </p>
          )}
        </header>
      )}
      <ContactList info={info} lead={mode.id === "developer" ? "github" : null} />
    </>
  );
  const inMain = look && headInMain(look.body);

  return (
    <div
      className={`resume resume--${template.base}${root.className}`}
      lang={pageLang(resume)}
      dir={direction(theme.language)}
      data-layout={template.layout}
      {...root.attrs}
      data-spacing={theme.spacing}
      data-margins={theme.margins}
      data-align={theme.align}
      data-photo={theme.photo}
      ref={ref}
      style={{
        "--r-primary": theme.primary,
        "--r-secondary": theme.secondary,
        fontFamily: fontStack(theme.fontFamily, theme.language),
        ...(look ? { "--r-zoom": zoom, "--pages": sizes.pages, "--page-content": `${sizes.content}px`, "--sheet-h": `${sizes.sheet}px` } : {}),
        ...root.vars,
      }}
    >
      {finish && <style>{finish}</style>}
      {page && <style>{page}</style>}
      {/* Text size scales everything inside the page margins, so each template keeps its proportions. */}
      <RtlPage value={direction(theme.language) === "rtl"}><div className="r-zoom" style={{ zoom }}>
        {!inMain && head}

        <div className="r-body">
          <div className="r-col r-main">
            {inMain && <div className="r-headblock">{head}</div>}
            {main.map((id) => (
              <Section key={id} id={id} resume={resume} t={t} newPage={startsNewPage(resume, id)} />
            ))}
          </div>
          {twoCol && (
            <div className="r-col r-side">
              {side.map((id) => (
                <Section key={id} id={id} resume={resume} t={t} />
              ))}
            </div>
          )}
        </div>
      </div></RtlPage>
    </div>
  );
}

export default ResumePreview;
