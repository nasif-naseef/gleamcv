// Which entry cards print, and how each one is headed. One place, so the page, the plain text,
// the Word file and the JSON Resume file all agree.
import { hasText, isCustom } from "./model";

// A card prints when it holds any text. One that is empty everywhere stays out. An experience
// entry counts only for its own fields here; its earlier roles are checked on their own.
export const hasOwnText = (item) => hasText({ ...item, roles: undefined });
export const present = (list) => (list ?? []).filter(hasOwnText);

// The field that titles a card, and the line under it, per kind of entry.
const HEAD = {
  experience: ["postname", "company"],
  education: ["school", "course"],
  volunteering: ["role", "org"],
  references: ["name", "relation"],
  projects: ["name"],
  certificates: ["name"],
  custom: ["title", "subtitle"],
};

const text = (v) => (typeof v === "string" ? v.trim() : "");

// {title, org}. A card typed without a title is headed by the line under it (the company, the
// course) instead of vanishing, and that line is not printed twice.
export function headOf(item, section) {
  const [titleKey, orgKey] = HEAD[isCustom(section) ? "custom" : section];
  const org = orgKey ? item[orgKey] ?? "" : "";
  return text(item[titleKey]) ? { title: item[titleKey], org } : { title: org, org: "" };
}

// A language is a name and a level. A level with no name stands alone.
export function languageHead(language, t) {
  const level = text(language.level) ? t.level(language.level) : "";
  return text(language.name) ? { title: language.name, org: level } : { title: level, org: "" };
}
