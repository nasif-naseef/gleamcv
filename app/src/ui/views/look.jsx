import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useApp } from "../context";
import { Button, ColourDots, Notice, Segmented, Subheading, TextButton } from "../controls";
import { Icon } from "../icons";
import ViewFrame from "../ViewFrame";
import FitNote from "../finish/FitNote";
import LookGrid from "../finish/LookGrid";
import { pictureResume } from "../finish/sample";
import { spreadFrom } from "../finish/spread";
import { FILTERS, allEntries, coloursOf, currentId, filterEntries, faceLabel, pairingsOf, surprise } from "../finish/looks";
import { LANGUAGES } from "../../resume/i18n";
import { FONT_OPTIONS, ENTRY_SECTIONS, TAG_SECTIONS } from "../../resume/model";
import { legible, weakColors } from "../../resume/contrast";
import { TEXT_MIN_PT, bodyPoints } from "../../looks/record";
import { TEMPLATES } from "../../resume/templates";
import { editedStyle } from "../../resume/styles";
import "../finish/look.css";

// Everything a template picture shows besides how it is dressed.
const contentKeys = (r) => [r.info, r.sections, r.custom, r.mode, ...ENTRY_SECTIONS.map((s) => r[s]), ...TAG_SECTIONS.map((s) => r[s])];
const contentText = (r) => JSON.stringify([r.info, r.sections, r.custom, r.mode, ENTRY_SECTIONS.map((s) => r[s]), TAG_SECTIONS.map((s) => r[s])]);
const hash = (text) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(36);
};

export default function View() {
  const app = useApp();
  const { resume } = app;
  const filterId = useId();
  // What they came with: the look to go back to, and the template that stays first.
  const [came] = useState(() => ({ theme: resume.theme, resume }));
  const [filter, setFilter] = useState(() => (filterEntries(came.resume, "foryou").length > 2 ? "foryou" : "all"));
  const [round, setRound] = useState(0);
  const [note, setNote] = useState("");
  const selected = currentId(resume);

  const entries = useMemo(() => {
    const list = filterEntries(came.resume, filter);
    if (list.some((e) => e.id === selected)) return list;
    const picked = allEntries(came.resume).find((e) => e.id === selected) ?? allEntries(resume).find((e) => e.id === selected);
    return picked ? [list[0], picked, ...list.slice(1)] : list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [came, filter, selected]);
  const entry = allEntries(resume).find((e) => e.id === selected) ?? entries[0];

  // The pictures show the person's words (or the example), each template in its own look. The
  // chosen template's picture follows the page; the rest keep the look they had when this opened.
  const content = useMemo(() => hash(contentText(resume)), contentKeys(resume)); // eslint-disable-line react-hooks/exhaustive-deps
  const pageOptions = [resume.theme.paper, resume.theme.language, resume.theme.photo];
  const base = useMemo(
    () => pictureResume({ ...resume, theme: { ...came.theme, paper: resume.theme.paper, language: resume.theme.language, photo: resume.theme.photo } }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [content, came, ...pageOptions]
  );
  const live = useMemo(() => pictureResume(resume), [resume]);

  const changed = JSON.stringify(resume.theme) !== JSON.stringify(came.theme);
  const setLook = (patch) => app.setTheme(patch);
  // A new template brings its own look, but a colour or font the person chose stays theirs.
  const pickTemplate = (id) => {
    if (id === selected) return;
    const mine = editedStyle(resume);
    const keep = Object.fromEntries(["primary", "secondary", "activeIndex", "fontFamily"].filter((k) => k in mine).map((k) => [k, mine[k]]));
    setLook({ template: id });
    if (Object.keys(keep).length) setLook(keep);
  };
  const back = () => {
    app.setTheme(came.theme);
    setNote("");
  };

  // ---- colour ----
  const colours = useMemo(() => coloursOf(entry, resume), [entry, resume.theme.palette]); // eslint-disable-line react-hooks/exhaustive-deps
  const custom = !colours.some((c) => c.value.toLowerCase() === resume.theme.primary.toLowerCase());
  const pickColour = (colour, event) => spreadFrom(event, () => setLook({ primary: colour.value, secondary: colour.secondary, activeIndex: -1 }));
  const ownColour = (hex) => {
    const primary = legible(hex, 4.5) ?? hex;
    setLook({ primary, secondary: legible(hex, 3) ?? hex, activeIndex: -1 });
    setNote(primary.toLowerCase() !== hex.toLowerCase() ? "That colour was too light to read in print, so it is a little darker." : "");
  };
  const weak = weakColors(resume.theme);

  // ---- font, spacing and the rest ----
  const pairs = pairingsOf(entry);
  const short = (name) => name.replace(/^IBM /, "").replace(/ Sans$/, "").replace(/ \d+$/, "");
  const fonts = pairs.length ? pairs.map((p) => ({ value: p.value, label: short(p.label) })) : FONT_OPTIONS.slice(0, 3).map((f) => ({ value: f.value, label: short(f.label) }));
  if (!fonts.some((f) => f.value === resume.theme.fontFamily)) fonts.unshift({ value: resume.theme.fontFamily, label: short(faceLabel(resume.theme.fontFamily)) });
  const fontValue = fonts.some((f) => f.value === resume.theme.fontFamily) ? resume.theme.fontFamily : undefined;
  const sizes = [
    ["small", "Small"],
    ["medium", "Medium"],
    ["large", "Large"],
  ].filter(([v]) => !entry.look || v !== "small" || bodyPoints(entry.look, "small") >= TEXT_MIN_PT);
  const option = (key, list) => ({ label: key, value: resume.theme[key], options: list.map(([value, label]) => ({ value, label })), onChange: (v) => setLook({ [key]: v }) });

  const deal = () => {
    const card = surprise({ resume, round });
    setRound((r) => r + 1);
    if (!card) {
      setNote("That is every idea for today.");
      return;
    }
    app.applyStyle(card);
    setNote(`Tried ${TEMPLATES[card.template]?.label ?? "a new look"}. Press again for another.`);
  };
  const done = () => {
    if (changed) app.toast("Look changed.", { label: "Undo", onClick: () => app.setTheme(came.theme) });
    app.go("write");
  };

  return (
    <ViewFrame title="Choose a look" dock={false} sheet="look" note={<FitNote />} next={{ label: "Done", icon: "check", onClick: done }} className="look-view">
      <div className="look-bar">
        <label className="look-show">
          <span>Show</span>
          <select className="input look-select" value={filter} onChange={(e) => setFilter(e.target.value)} id={`${filterId}-filter`}>
            {FILTERS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <Button variant="line" icon="spark" onClick={deal}>
          Surprise me
        </Button>
        {changed && (
          <TextButton icon="x" onClick={back}>
            Back to how it was
          </TextButton>
        )}
      </div>
      <p className="look-count visually-hidden" role="status">{`${entries.length} ${entries.length === 1 ? "template" : "templates"} shown`}</p>
      {note && (
        <p className="look-note" role="status">
          {note}
        </p>
      )}
      <LookGrid entries={entries} selected={selected} onPick={pickTemplate} base={base} live={live} content={content} />

      <div className="look-rows">
        <div className="look-row">
          <span className="look-label" aria-hidden="true">Colour</span>
          <div className="look-colours">
            <ColourDots label="Colour" colours={colours} value={custom ? null : colours.find((c) => c.value.toLowerCase() === resume.theme.primary.toLowerCase())?.value} onPick={pickColour} />
            <label className="look-own press" data-on={custom ? "" : undefined} title="Your own colour">
              <input type="color" aria-label="Your own colour" value={/^#[\da-f]{6}$/i.test(resume.theme.primary) ? resume.theme.primary : "#34678c"} onChange={(e) => ownColour(e.target.value)} />
              <i style={custom ? { "--dot": resume.theme.primary } : undefined} aria-hidden="true">{custom ? null : <Icon name="plus" size={16} />}</i>
            </label>
          </div>
        </div>
        {weak.length > 0 && <Notice tone="warn" title="This colour is pale on paper">It may be hard to read when printed. A little darker would be safer.</Notice>}
        <div className="look-row">
          <span className="look-label" aria-hidden="true">Font</span>
          <Segmented label="Font" value={fontValue} options={fonts} onChange={(v) => setLook({ fontFamily: v })} />
        </div>
        <div className="look-row">
          <span className="look-label" aria-hidden="true">Spacing</span>
          <Segmented label="Spacing" value={resume.theme.spacing} options={[{ value: "compact", label: "Tight" }, { value: "normal", label: "Normal" }, { value: "relaxed", label: "Roomy" }]} onChange={(v) => setLook({ spacing: v })} />
        </div>
        <div className="look-row">
          <span className="look-label" aria-hidden="true">Paper</span>
          <Segmented label="Paper" value={resume.theme.paper} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "US Letter" }]} onChange={(v) => setLook({ paper: v })} />
        </div>
      </div>

      <details className="look-more">
        <summary>More page options</summary>
        <Subheading>Margins</Subheading>
        <Segmented {...option("margins", [["narrow", "Narrow"], ["normal", "Normal"], ["wide", "Wide"]])} label="Margins" />
        <Subheading>Text size</Subheading>
        <Segmented {...option("size", sizes)} label="Text size" />
        <Subheading>Photo</Subheading>
        <Segmented {...option("photo", [["auto", "Auto"], ["round", "Round"], ["square", "Square"], ["hidden", "Off"]])} label="Photo" />
        <p className="look-hint">A photo shows only if you add one.</p>
        <Subheading>Page language</Subheading>
        <select className="input look-select" aria-label="Page language" value={resume.theme.language} onChange={(e) => setLook({ language: e.target.value })}>
          {Object.entries(LANGUAGES).map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
        <p className="look-hint">This sets the headings and fixed words on the page, not what you wrote.</p>
      </details>
    </ViewFrame>
  );
}
