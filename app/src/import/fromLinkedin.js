import { classify } from "./contact.js";
import { blankInfo, TITLES } from "./parts.js";

// LinkedIn's own columns map straight onto the resume, so these parts are marked sure.
const lines = (text) =>
  (text ?? "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-•*·●▪]\s+/, "").trim())
    .filter(Boolean)
    .join("\n");

export function fromLinkedinTables(t) {
  const parts = [];
  const unplaced = [];
  const info = blankInfo();
  const profile = t.profile?.[0];
  if (profile) {
    info.name = [profile["First Name"], profile["Last Name"]].filter(Boolean).join(" ");
    info.subtitle = profile.Headline ?? "";
    info.userdesc = profile.Summary ?? "";
    info.address = profile["Geo Location"] || profile.Address || "";
    for (const m of (profile.Websites ?? "").matchAll(/(?:[A-Z_]+:)?(https?:\/\/[^\],\s]+)/g)) {
      const c = classify(m[1]);
      if (c && !info[c.field]) info[c.field] = c.value;
      else if (!info.portfolio) info.portfolio = m[1];
    }
    if (profile["Twitter Handles"]) unplaced.push({ text: profile["Twitter Handles"], where: "Contact details" });
  }
  const email = t.emails?.find((r) => /^yes$/i.test(r.Primary)) ?? t.emails?.[0];
  if (email) info.email = email["Email Address"];
  if (t.phones?.[0]) info.contact = t.phones[0].Number;
  parts.push({ id: "contact", title: TITLES.contact, heading: null, sure: "high", info });
  if (info.userdesc) parts.push({ id: "summary", title: TITLES.summary, heading: null, sure: "high", text: info.userdesc });

  const entry = (fields, unread = []) => ({ fields, sure: "high", unread: unread.filter((k) => !fields[k]) });
  if (t.positions?.length) {
    parts.push({
      id: "experience", title: TITLES.experience, heading: null, sure: "high",
      entries: t.positions.map((r) => {
        if (r.Location) unplaced.push({ text: r.Location, where: `Experience: ${r.Title || r["Company Name"]}` });
        return entry({ postname: r.Title, company: r["Company Name"], from: r["Started On"], to: r["Finished On"], expdesc: lines(r.Description) }, ["postname", "company", "from"]);
      }),
    });
  }
  if (t.education?.length) {
    parts.push({
      id: "education", title: TITLES.education, heading: null, sure: "high",
      entries: t.education.map((r) => entry({ school: r["School Name"], course: r["Degree Name"], from: r["Start Date"], to: r["End Date"], ach: [lines(r.Notes), lines(r.Activities)].filter(Boolean).join("\n") }, ["school", "course"])),
    });
  }
  if (t.skills?.length) parts.push({ id: "skills", title: TITLES.skills, heading: null, sure: "high", tags: t.skills.map((r) => r.Name).filter(Boolean).slice(0, 300) });
  if (t.projects?.length) {
    parts.push({
      id: "projects", title: TITLES.projects, heading: null, sure: "high",
      entries: t.projects.map((r) => {
        const when = [r["Started On"], r["Finished On"]].filter(Boolean).join(" - ");
        if (when) unplaced.push({ text: when, where: `Projects: ${r.Title}` });
        return entry({ name: r.Title, link: r.Url, tech: "", desc: lines(r.Description) }, ["name"]);
      }),
    });
  }
  if (t.certifications?.length) {
    parts.push({
      id: "certificates", title: TITLES.certificates, heading: null, sure: "high",
      entries: t.certifications.map((r) => entry({ name: r.Name, link: r.Url, certified: r["Started On"], desc: [r.Authority, r["License Number"]].filter(Boolean).join("\n") }, ["name"])),
    });
  }
  if (t.languages?.length) {
    parts.push({ id: "languages", title: TITLES.languages, heading: null, sure: "high", entries: t.languages.map((r) => entry({ name: r.Name, level: r.Proficiency })) });
  }
  if (t.volunteering?.length) {
    parts.push({
      id: "volunteering", title: TITLES.volunteering, heading: null, sure: "high",
      entries: t.volunteering.map((r) => entry({ role: r.Role, org: r["Company Name"], from: r["Started On"], to: r["Finished On"], desc: lines(r.Description) }, ["role", "org"])),
    });
  }
  if (t.honors?.length) parts.push({ id: "achievements", title: TITLES.achievements, heading: null, sure: "high", tags: t.honors.map((r) => r.Title).filter(Boolean) });
  return { kind: "linkedin", language: "en", parts, unplaced };
}
