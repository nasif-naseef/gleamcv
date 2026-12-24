import { useMemo, useRef, useState } from "react";
import { useApp } from "../context";
import { Area, Button, Field, ListRow, Notice, Rows, Subheading, TextButton, TwoUp } from "../controls";
import { Icon } from "../icons";
import { saveBlob } from "../../component/saveBlob";
import { safeHref } from "../../resume/inline";
import { INTERVIEW_KINDS, INTERVIEW_KIND_LABELS, STATUSES, STATUS_LABELS, applicationsCsv, applicationsFile, parseApplications } from "../../resume/jobs";
import { calendarFile } from "../../resume/ics";
import { fileSlug } from "../../resume/filename";
import { describe, keyFor } from "../../resume/library";
import { checkFileSize } from "../../import/errors.js";
import { loadResume } from "../../resume/model";
import { OTHER_SCRIPT_NOTE, adTerms, matchTerms, nonLatinShare, skillsInAd } from "../../resume/keywords";
import { downloadText } from "../safety/backup";
import AskAi from "../write/AskAi";
import "../write/write.css";
import Select from "../finish/Select";
import { byNextThing, nowLocal } from "../finish/nextThing";
import ViewFrame from "../ViewFrame";
import "../finish/jobs.css";

const titleOf = (job) => [job.role, job.company].filter((v) => v.trim()).join(", ") || "New application";

// The ad's names and repeated words against the resume that was sent. For an ad mostly in another
// script the word match is partial, and the note says so; the resume's own skills the ad names are listed.
function AdMatch({ job, resume }) {
  const result = useMemo(() => {
    if (!job.ad.trim() || !resume) return null;
    const other = nonLatinShare(job.ad) > 0.3;
    const match = matchTerms(adTerms(job.ad), resume);
    return { match, other, skills: other ? skillsInAd(job.ad, resume) : [] };
  }, [job.ad, resume]);
  if (!job.ad.trim()) return null;
  if (!resume) return <p className="jobs-text">Pick a resume under "Resume sent" to compare with.</p>;
  const { match, other, skills } = result;
  const chips = (list) => (
    <ul className="jobs-chips">
      {list.map((t) => (
        <li key={t.term}>{t.count > 1 ? `${t.term} ×${t.count}` : t.term}</li>
      ))}
    </ul>
  );
  const missing = match.terms.filter((t) => !t.found);
  const present = match.terms.filter((t) => t.found);
  return (
    <div role="group" aria-label="Keyword match">
      {other && <Notice tone="info">{OTHER_SCRIPT_NOTE}</Notice>}
      <p className="jobs-text" role="status">
        {match.total ? `${match.found} of ${match.total} terms from the ad are in this resume.` : "No tools, names or repeated words found in this ad."}
      </p>
      {missing.length > 0 && (
        <>
          <h3 className="jobs-mini">Not in your resume</h3>
          {chips(missing)}
        </>
      )}
      {present.length > 0 && (
        <>
          <h3 className="jobs-mini">In your resume</h3>
          {chips(present)}
        </>
      )}
      {skills.length > 0 && (
        <>
          <h3 className="jobs-mini">Your skills the ad mentions</h3>
          {chips(skills)}
        </>
      )}
      <p className="jobs-text">Matches whole words, not meaning, and can miss a tool written in lowercase.</p>
    </div>
  );
}

// An interview or a contact list on one application: rows with their own remove button.
function Items({ job, list, store, heading, addLabel, fields, removeLabel }) {
  const items = job[list];
  const box = useRef(null);
  const add = () => {
    const id = store.addItem(job.id, list);
    requestAnimationFrame(() => box.current?.querySelector(`[data-item="${id}"] input, [data-item="${id}"] select`)?.focus());
  };
  const remove = (item, at) => {
    const next = items[at + 1] ?? items[at - 1];
    store.removeItem(job.id, list, item.id);
    requestAnimationFrame(() => (next ? box.current?.querySelector(`[data-item="${next.id}"] .jobs-remove`) : box.current?.querySelector(".jobs-add"))?.focus());
  };
  return (
    <div ref={box}>
      <Subheading>{heading}</Subheading>
      {items.map((item, at) => (
        <div key={item.id} data-item={item.id} className="jobs-item" role="group" aria-label={`${heading} ${at + 1}`}>
          {fields(item, (field, value) => store.updateItem(job.id, list, item.id, field, value))}
          <button type="button" className="jobs-remove press" aria-label={removeLabel(item, at)} onClick={() => remove(item, at)}>
            <Icon name="trash" size={18} />
          </button>
        </div>
      ))}
      <TextButton icon="plus" className="jobs-add" onClick={add}>
        {addLabel}
      </TextButton>
    </div>
  );
}

function Detail({ job }) {
  const app = useApp();
  const { jobs, library } = app;
  const resumes = library.index.items.map((item) => describe(item));
  const known = resumes.some((r) => r.id === (job.resume || library.index.active));
  const sentId = job.resume || library.index.active;
  // The resume sent, from storage; the open one is read from the screen.
  const sent = useMemo(() => (!known ? null : sentId === library.index.active ? app.resume : loadResume(window.localStorage, keyFor(sentId))), [known, sentId, library.index.active, app.resume]);
  const href = job.link && safeHref(job.link);
  const events = calendarFile([job]);
  const update = (field) => (value) => jobs.update(job.id, field, value);
  const remove = () => {
    jobs.remove(job.id);
    app.go("jobs");
  };
  return (
    <ViewFrame title={titleOf(job)} dock={false} sheet="full" className="jobs-view" next={{ label: "All jobs", onClick: () => app.go("jobs") }} note={href ? <a href={href} target="_blank" rel="noreferrer">Open the job ad</a> : null}>
      <Field label="Company" placeholder="Acme Inc." value={job.company} onChange={update("company")} />
      <Field label="Role" placeholder="Senior Engineer" value={job.role} onChange={update("role")} />
      <Select label="Where it stands" value={job.status} onChange={update("status")}>
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </Select>
      <TwoUp>
        <Field label="Date applied" type="date" value={job.date} onChange={update("date")} />
        <Field label="Follow up on" type="date" value={job.followUp} onChange={update("followUp")} />
      </TwoUp>
      <Select label="Resume sent" value={job.resume} onChange={update("resume")}>
        <option value="">Not sent yet</option>
        {job.resume && !resumes.some((r) => r.id === job.resume) && <option value={job.resume}>{job.resume}</option>}
        {resumes.map((r) => (
          <option key={r.id} value={r.id}>
            {r.title}
          </option>
        ))}
      </Select>
      <Field label="Job ad link" type="url" placeholder="https://…" value={job.link} onChange={update("link")} />

      <Items
        job={job}
        list="interviews"
        store={jobs}
        heading="Interviews"
        addLabel="Add an interview"
        removeLabel={(_, at) => `Remove interview ${at + 1}`}
        fields={(item, set) => (
          <>
            <Field label="Date and time" type="datetime-local" value={item.when} onChange={(v) => set("when", v)} />
            <Select label="Kind" value={item.kind} onChange={(v) => set("kind", v)}>
              {INTERVIEW_KINDS.map((k) => (
                <option key={k} value={k}>
                  {INTERVIEW_KIND_LABELS[k]}
                </option>
              ))}
            </Select>
            <Field label="Notes" placeholder="Who, what to prepare" value={item.notes} onChange={(v) => set("notes", v)} />
          </>
        )}
      />
      <Items
        job={job}
        list="contacts"
        store={jobs}
        heading="Contacts"
        addLabel="Add a contact"
        removeLabel={(c, at) => (c.name.trim() ? `Remove contact ${c.name}` : `Remove contact ${at + 1}`)}
        fields={(item, set) => (
          <>
            <Field label="Name" placeholder="Sam Lee" value={item.name} onChange={(v) => set("name", v)} />
            <Field label="Role" placeholder="Recruiter" value={item.role} onChange={(v) => set("role", v)} />
            <Field label="Email or link" placeholder="sam@example.com" value={item.contact} onChange={(v) => set("contact", v)} />
          </>
        )}
      />

      <Area label="Notes" placeholder="Who you spoke to, next steps, salary range" formatting={false} rows={3} value={job.notes} onChange={update("notes")} />

      <Area label="The job ad" hint="Paste the ad to see which of its words your resume has." formatting={false} rows={5} value={job.ad} onChange={update("ad")} />
      <AdMatch job={job} resume={sent} />
      {sent && sentId === library.index.active && !app.empty && <AskAi kind="tailor" data={{ role: job.role, company: job.company, ad: job.ad, resume: sent }} label="Ask your AI to fit my resume to this job" />}

      <Subheading>Calendar</Subheading>
      <p className="jobs-text">{events.count ? `${events.count === 1 ? "1 date" : `${events.count} dates`} here: interviews and the follow-up. The file opens in any calendar app, in your own time zone.` : "Add an interview time or a follow-up date to put it in your calendar."}</p>
      <Button variant="line" icon="save" disabled={!events.count} onClick={() => downloadText(`${jobFile(job)}.ics`, events.text, "text/calendar;charset=utf-8")}>
        Add to calendar
      </Button>

      <div className="jobs-danger">
        <Button variant="danger" icon="trash" onClick={remove}>
          Remove this application
        </Button>
        <p className="jobs-text">You can undo it for a few seconds afterwards.</p>
      </div>
    </ViewFrame>
  );
}

const jobFile = (job) => fileSlug([job.company, job.role].filter((v) => v.trim()).join(" "), "application");

// Where you have sent your resume: the list by what to do next, adding a job asks only for the
// company and the role, and each application opens to the rest.
export default function View() {
  const app = useApp();
  const { jobs, library } = app;
  const [adding, setAdding] = useState(false);
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [message, setMessage] = useState({ text: "", error: false });
  const fileInput = useRef(null);
  const now = nowLocal();
  const rows = useMemo(() => byNextThing(jobs.jobs, now), [jobs.jobs, now]);
  const open = app.params?.id ? jobs.jobs.find((j) => j.id === app.params.id) : null;
  if (open) return <Detail job={open} />;

  const create = (e) => {
    e.preventDefault();
    const id = jobs.add(library.index.active);
    jobs.update(id, "company", company.trim());
    jobs.update(id, "role", role.trim());
    setCompany("");
    setRole("");
    setAdding(false);
    app.go("jobs", { id });
  };
  const nameOf = (id) => {
    const item = library.index.items.find((i) => i.id === (id || library.index.active));
    return item ? describe(item, window.localStorage, item.id === library.index.active ? app.resume : undefined).title : "";
  };
  const save = (file, type) => {
    const { filename, text } = file(jobs.jobs, nameOf);
    downloadText(filename, text, type);
  };
  const onFile = async (e) => {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    try {
      checkFileSize(picked);
      const { added, skipped } = jobs.importJobs(parseApplications(await picked.text()));
      const n = (c) => `${c} application${c === 1 ? "" : "s"}`;
      setMessage({ text: [added ? `Added ${n(added)}.` : "Nothing new to add.", skipped ? `${n(skipped)} ${skipped === 1 ? "was" : "were"} already here and kept as they are.` : ""].filter(Boolean).join(" "), error: false });
    } catch (err) {
      setMessage({ text: err.message, error: true });
    }
  };
  const calendar = calendarFile(jobs.jobs);
  const count = jobs.jobs.length;

  return (
    <ViewFrame
      title="Jobs you are applying for"
      dock={false}
      sheet="full"
      className="jobs-view"
      lede={count ? undefined : "A private list on this device: the job, the resume you sent, and what to do next."}
      next={adding ? { label: "Back to my resume", onClick: () => app.go("write") } : { label: "Add a job", icon: "plus", onClick: () => setAdding(true) }}
      note={adding ? undefined : <Button variant="quiet" onClick={() => app.go("write")}>Back to my resume</Button>}
    >
      {!jobs.saved && <Notice tone="error">Not saved: the device is full. Save a file below to keep this list.</Notice>}
      {adding && (
        <form className="jobs-add-form" onSubmit={create} aria-label="Add a job">
          <TwoUp>
            <Field label="Company" placeholder="Acme Inc." value={company} onChange={setCompany} autoFocus />
            <Field label="Role" placeholder="Senior Engineer" value={role} onChange={setRole} />
          </TwoUp>
          <div className="jobs-actions">
            <Button type="submit" variant="solid" icon="plus" disabled={!company.trim() && !role.trim()}>
              Add
            </Button>
            <Button variant="quiet" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}
      {count === 0 && !adding ? (
        <p className="jobs-text">Nothing here yet. Add a job when you find one worth applying for. Paste its ad to see which of its words your resume has.</p>
      ) : (
        <Rows>
          {rows.map(({ job, next }) => (
            <ListRow
              key={job.id}
              className="jobs-row"
              title={titleOf(job)}
              detail={next.text === STATUS_LABELS[job.status] ? undefined : next.text}
              aria-label={[titleOf(job), STATUS_LABELS[job.status], next.text === STATUS_LABELS[job.status] ? "" : next.text].filter(Boolean).join(", ")}
              trailing={<span className="jobs-status" data-status={job.status}>{STATUS_LABELS[job.status]}</span>}
              onClick={() => app.go("jobs", { id: job.id })}
            />
          ))}
        </Rows>
      )}

      <Subheading>Files</Subheading>
      <p className="jobs-text">{count ? "Everything stays on this device. Save a copy to keep, or to move the list to another computer." : "Have a list from another computer? Open the file you saved there."}</p>
      <div className="jobs-actions">
        {count > 0 && (
          <>
            <Button variant="line" icon="save" onClick={() => save(applicationsFile, "application/json")}>
              Save a copy
            </Button>
            <Button variant="line" icon="save" onClick={() => save((list, nameOf) => applicationsCsv(list, nameOf), "text/csv;charset=utf-8")}>
              Spreadsheet
            </Button>
            <Button variant="line" icon="save" disabled={!calendar.count} onClick={() => downloadText(calendar.filename, calendar.text, "text/calendar;charset=utf-8")}>
              Calendar file
            </Button>
          </>
        )}
        <Button variant="line" icon="file" onClick={() => fileInput.current?.click()}>
          Open a saved list
        </Button>
        <input ref={fileInput} type="file" accept="application/json,.json" hidden aria-label="Open an applications file" onChange={onFile} />
      </div>
      <p className={message.error ? "field-error" : "jobs-text"} role={message.error ? "alert" : "status"}>
        {message.text || (calendar.count ? "The calendar file holds every interview and follow-up date." : "")}
      </p>
    </ViewFrame>
  );
}
