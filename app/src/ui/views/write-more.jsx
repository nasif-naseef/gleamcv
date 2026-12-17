import { useLayoutEffect, useRef, useState } from "react";
import { useApp } from "../context";
import { Area, Button, Field, ListRow, Notice, Segmented, Subheading, Switch, TextButton } from "../controls";
import { Icon } from "../icons";
import { entriesOf, hasText, isCustom, sectionOrder, startsNewPage } from "../../resume/model";
import { getMode } from "../../resume/modes";
import { hasProjectsPlace } from "../sections";
import EntrySection from "../write/EntrySection";
import Examples from "../write/Examples";
import Tags from "../write/Tags";
import { guide } from "../write/guidance";
import { OPTIONAL_ADDS, sectionName } from "../write/names";
import "../write/write.css";
import WriteFrame from "./WriteFrame";

const TAGS = ["achievements", "interests"];

// A section in a narrow side column cannot start a page, so it is not offered.
const canStartPage = (resume, id) => startsNewPage({ ...resume, sections: { ...resume.sections, newPage: [id] } }, id);

// How many things are in a section, for its row.
function countOf(resume, id) {
  if (TAGS.includes(id)) return resume[id].length;
  return entriesOf(resume, id).filter((e) => hasText({ ...e, roles: undefined })).length;
}
const countText = (n) => (n === 0 ? "Nothing yet" : n === 1 ? "1 item" : `${n} items`);

// What is in one open section: its help, its entries or its list, and (for ones that can leave) a way out.
function Body({ id, onRemoved }) {
  const app = useApp();
  const { resume } = app;
  const g = guide(isCustom(id) ? "custom" : id, resume.mode);
  const leaves = isCustom(id) || ["languages", "volunteering", "interests", "references"].includes(id);
  return (
    <div className="more-body" role="group" aria-label={sectionName(resume, id)}>
      {g.help && <p className="lede">{g.help}</p>}
      {isCustom(id) && <Field label="Name of this section" placeholder="Publications" value={resume.custom.find((c) => c.id === id)?.title ?? ""} onChange={(v) => app.renameSection(id, v)} data-field="section-name" />}
      {TAGS.includes(id) ? (
        <>
          <Tags
            section={id}
            variant={id === "achievements" ? "list" : "chips"}
            label={id === "achievements" ? "Add an achievement" : "Add an interest"}
            placeholder={g.placeholder}
            hint="Press Enter after each one."
            empty="Nothing here yet."
          />
          <Examples examples={g.examples} />
        </>
      ) : (
        <EntrySection section={id} />
      )}
      {leaves && (
        <TextButton
          icon="trash"
          className="danger"
          onClick={() => {
            app.removeSection(id);
            onRemoved();
          }}
        >
          {isCustom(id) ? "Delete this section" : "Take this section off the page"}
        </TextButton>
      )}
    </div>
  );
}

// Add a section (first, so it is never below the fold), then the sections that live here, then their
// order and visibility, then what the resume is for.
export default function View() {
  const app = useApp();
  const { resume, audience } = app;
  const mode = getMode(resume.mode);
  const root = useRef(null);
  const after = useRef(null); // what to do after the next render: focus
  const [open, setOpen] = useState(null);

  useLayoutEffect(() => {
    const f = after.current;
    after.current = null;
    f?.(root.current);
  });

  const added = resume.sections.added;
  const mine = [...(hasProjectsPlace(resume.mode) ? [] : ["projects"]), "certificates", "achievements", ...["languages", "volunteering", "interests", "references"].filter((id) => added.includes(id)), ...resume.custom.map((c) => c.id)];
  const adders = OPTIONAL_ADDS.filter((o) => !added.includes(o.id));
  const order = sectionOrder(resume, mode);
  const hidden = resume.sections.hidden;

  const add = (kind) => {
    const id = app.addSection(kind);
    setOpen(id);
    // The new section opens with focus in its first field (the name, for a section of your own).
    after.current = (el) => el?.querySelector(`[data-section="${id}"] input, [data-section="${id}"] textarea`)?.focus();
  };

  const move = (id, step, e) => {
    app.moveSection(id, step);
    const keep = e.currentTarget.dataset.dir;
    // The button that was pressed can be disabled by the move (the section reached an end): the other one takes focus.
    after.current = (el) => {
      const row = el?.querySelector(`[data-order="${id}"]`);
      const same = row?.querySelector(`[data-dir="${keep}"]`);
      (same && !same.disabled ? same : row?.querySelector("[data-dir]:not(:disabled)"))?.focus();
    };
  };

  return (
    <WriteFrame section="more" lede={guide("more", resume.mode).help}>
      <div className="more" ref={root}>
        <section className="more-block" aria-labelledby="more-add">
          <Subheading>
            <span id="more-add">Add a section</span>
          </Subheading>
          <div className="adders">
            {adders.map((o) => (
              <Button key={o.id} variant="line" icon="plus" onClick={() => add(o.id)}>
                {o.label}
              </Button>
            ))}
            <Button variant="line" icon="plus" onClick={() => add("custom")}>
              A section of your own
            </Button>
          </div>
        </section>

        <section className="more-block" aria-labelledby="more-yours">
          <Subheading>
            <span id="more-yours">Your sections</span>
          </Subheading>
          <ul className="more-list">
            {mine.map((id) => {
              const isOpen = open === id;
              return (
                <li key={id} data-section={id}>
                  <ListRow
                    title={sectionName(resume, id)}
                    detail={countText(countOf(resume, id))}
                    expanded={isOpen}
                    onClick={() => setOpen(isOpen ? null : id)}
                    aria-label={`${sectionName(resume, id)}, ${countText(countOf(resume, id))}`}
                  />
                  {isOpen && (
                    <Body
                      id={id}
                      onRemoved={() => {
                        setOpen(null);
                        // The section is gone: focus goes to the first button of this screen, not the page.
                        after.current = (el) => el?.querySelector(".adders button")?.focus();
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="more-block" aria-labelledby="more-order">
          <Subheading>
            <span id="more-order">Order and hide</span>
          </Subheading>
          <p className="field-hint">This is the order on the page. A hidden section keeps what you wrote.</p>
          <ol className="order">
            {order.map((id, i) => {
              const off = hidden.includes(id);
              const name = sectionName(resume, id);
              return (
                <li key={id} data-order={id} data-hidden={off || undefined}>
                  <span className="order-name">
                    {name}
                    {off && <small>Hidden</small>}
                  </span>
                  <button type="button" className="icon-btn press" data-dir="-1" aria-label={`Move ${name} up`} disabled={i === 0} onClick={(e) => move(id, -1, e)}>
                    <Icon name="up" size={18} />
                  </button>
                  <button type="button" className="icon-btn press" data-dir="1" aria-label={`Move ${name} down`} disabled={i === order.length - 1} onClick={(e) => move(id, 1, e)}>
                    <Icon name="down" size={18} />
                  </button>
                  <TextButton aria-pressed={off} aria-label={`${off ? "Show" : "Hide"} ${name} on the page`} onClick={() => app.toggleSection(id)}>
                    {off ? "Show" : "Hide"}
                  </TextButton>
                </li>
              );
            })}
          </ol>
          {resume.sections.order && (
            <TextButton icon="back" onClick={app.resetSections}>
              Back to the usual order
            </TextButton>
          )}
        </section>

        <section className="more-block" aria-labelledby="more-pages">
          <Subheading>
            <span id="more-pages">Start on a new page</span>
          </Subheading>
          <p className="field-hint">Each switch puts that section at the top of a fresh printed page.</p>
          {order
            .filter((id) => !hidden.includes(id) && canStartPage(resume, id))
            .map((id) => (
              <Switch
                key={id}
                label={`Start ${sectionName(resume, id)} on a new page`}
                checked={resume.sections.newPage.includes(id)}
                onChange={() => app.toggleNewPage(id)}
              />
            ))}
        </section>

        <section className="more-block" aria-labelledby="more-for">
          <Subheading>
            <span id="more-for">What is this resume for?</span>
          </Subheading>
          <Segmented label="What this resume is for" value={audience.choice.mode} options={audience.choices.map((c) => ({ value: c.mode, label: c.title }))} onChange={audience.choose} />
          <p className="field-hint">
            This sets the order of the sections, the hints and the example text. Nothing you wrote is removed.
            {resume.sections.order ? " Your own order of sections goes back to the usual one for the new choice." : ""}
          </p>
        </section>
        <Notice>Your sections save as you type, on this device.</Notice>
      </div>
    </WriteFrame>
  );
}
