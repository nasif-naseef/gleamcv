import { zipSync, strToU8 } from "fflate";

const csv = (rows) => rows.map((r) => r.map((c) => (/[",\n\r]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(",")).join("\n");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const when = (d) => (d === "now" ? "" : `${MONTHS[d[1] - 1]} ${d[0]}`);

// The CSV files of a LinkedIn data export for this person, as { name: text }.
export function linkedinFiles(p) {
  const [first, ...rest] = p.name.split(" ");
  return {
    "Profile.csv": csv([
      ["First Name", "Last Name", "Maiden Name", "Address", "Birth Date", "Headline", "Summary", "Industry", "Zip Code", "Geo Location", "Twitter Handles", "Websites", "Instant Messengers"],
      [first, rest.join(" "), "", "", "", p.title, p.summary, "Software", "", p.location, "", p.site ? `[PERSONAL:https://${p.site}]` : "", ""],
    ]),
    "Positions.csv": csv([
      ["Company Name", "Title", "Description", "Location", "Started On", "Finished On"],
      ...p.jobs.map((j) => [j.company, j.title, j.bullets.map((b) => `- ${b}`).join("\n"), p.location, when(j.from), when(j.to)]),
    ]),
    "Education.csv": csv([
      ["School Name", "Start Date", "End Date", "Notes", "Degree Name", "Activities"],
      ...p.education.map((e) => [e.school, String(e.from[0]), String(e.to[0]), "", e.course, ""]),
    ]),
    "Skills.csv": csv([["Name"], ...p.skills.map((s) => [s])]),
    "Languages.csv": csv([["Name", "Proficiency"], ...p.languages.map(([a, b]) => [a, b])]),
    "Email Addresses.csv": csv([["Email Address", "Confirmed", "Primary", "Updated On"], [p.email, "Yes", "Yes", "2024-01-01"]]),
    "PhoneNumbers.csv": csv([["Extension", "Number", "Type"], ["", p.phone, "Mobile"]]),
  };
}

// The zip, with the unrelated files an export also holds.
export function linkedinZip(p) {
  const files = { ...linkedinFiles(p), "Connections.csv": csv([["Notes:"], ["First Name", "Last Name", "Email Address"], ["Sam", "Example", ""]]), "messages.csv": csv([["FROM", "CONTENT"], ["Someone", "Hello"]]) };
  return zipSync(Object.fromEntries(Object.entries(files).map(([n, t]) => [n, strToU8(t)])));
}

export function linkedinTruth(p) {
  return {
    name: p.name, email: p.email, phone: p.phone, title: p.title, summary: p.summary,
    jobs: p.jobs.map((j) => ({ title: j.title, company: j.company, from: when(j.from), to: j.to === "now" ? "" : when(j.to), bullets: j.bullets })),
    education: p.education.map((e) => ({ school: e.school, course: e.course, from: String(e.from[0]), to: String(e.to[0]) })),
    skills: p.skills,
  };
}
