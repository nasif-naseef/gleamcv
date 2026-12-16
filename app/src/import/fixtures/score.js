// How much of a resume was read into the right place. `truth` is what the fixture wrote; `resume` is what
// the reader made. Every item is one value in one place: a name, an employer, a date, a bullet in its own job.
const norm = (s) => (s ?? "").replace(/\s+/g, " ").trim();

export function score(resume, truth) {
  const misses = [];
  let total = 0;
  let earned = 0;
  const check = (label, got, want) => {
    total++;
    if (norm(got) === norm(want)) earned++;
    else misses.push(`${label}: wanted "${norm(want)}", got "${norm(got)}"`);
  };
  const contains = (label, haystack, needle) => {
    total++;
    if (haystack.some((h) => norm(h) === norm(needle))) earned++;
    else misses.push(`${label}: "${norm(needle)}" not found in the right place`);
  };
  check("name", resume.info.name, truth.name);
  if (truth.email) check("email", resume.info.email, truth.email);
  if (truth.phone && !truth.noPhone) check("phone", resume.info.contact, truth.phone);
  if (truth.title) check("headline", resume.info.subtitle, truth.title);
  truth.jobs.forEach((j, i) => {
    const e = resume.experience[i] ?? {};
    check(`job ${i + 1} title`, e.postname, j.title);
    check(`job ${i + 1} employer`, e.company, j.company);
    check(`job ${i + 1} start`, e.from, j.from);
    check(`job ${i + 1} end`, e.to, j.to);
    const got = (e.expdesc ?? "").split("\n");
    j.bullets.forEach((b, k) => contains(`job ${i + 1} point ${k + 1}`, got, b));
  });
  truth.education.forEach((s, i) => {
    const e = resume.education[i] ?? {};
    check(`school ${i + 1}`, e.school, s.school);
    check(`course ${i + 1}`, e.course, s.course);
    check(`school ${i + 1} start`, e.from, s.from);
    check(`school ${i + 1} end`, e.to, s.to);
  });
  truth.skills.forEach((k) => contains("skill", resume.skills, k));
  return { earned, total, share: total ? earned / total : 1, misses };
}
