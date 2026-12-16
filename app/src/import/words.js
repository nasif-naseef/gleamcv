import { fold, plain } from "./fold.js";

// Words that say what a line of a job or school is. They only decide between
// readings (is "Ledgerline" the employer or the title?); they never change text.
const stems = (list) => list.map((w) => fold(w));

const TITLE_LONG = stems(`manager engineer developer analyst designer director consultant assistant specialist officer architect coordinator associate administrator scientist researcher teacher nurse accountant technician executive representative supervisor president founder editor writer producer trainee apprentice advisor adviser programmer operator therapist strategist recruiter controller auditor internship intern lecturer professor physician doctor paralegal
entwickler leiter leitung berater ingenieur sachbearbeiter praktikant werkstudent referent mitarbeiter verkaufer kaufmann kauffrau assistent spezialist techniker architekt administrator volontar geschaftsfuhrer
ingenieur responsable directeur directrice developpeur stagiaire chargee gestionnaire technicien alternant conseiller commercial analyste
gerente ingeniero ingeniera desarrollador analista director directora becario consultor asistente tecnico coordinador especialista administrador arquitecto practicante
engenheiro engenheira desenvolvedor estagiario estagiaria coordenador diretor
medewerker beheerder ontwikkelaar adviseur stagiair projectleider analist
sviluppatore ingegnere stagista consulente impiegato impiegata direttore coordinatore tecnico specialista amministratore addetto contabile
projektleiter projektmanager`.split(/\s+/));
const TITLE_SHORT = new RegExp(`\\b(?:lead|head|chef|chief|vp|ceo|cto|cfo|coo|cio|agent|clerk|owner|buyer|cook|driver|jefe|jefa|cuisinier|fahrer|koch|lawyer|attorney|planner|tester|marketer|designer)\\b`);

const COMPANY_WORDS = new RegExp(
  `(?:^|\\s)(?:inc|ltd|llc|plc|gmbh|ag|sa|sas|sarl|sl|slu|bv|nv|srl|spa|ab|oy|kg|ug|ohg|co|corp|corporation|company|group|groep|gruppe|groupe|holding|bank|labs|technologies|technology|systems|systeme|solutions|studio|agency|partners|associates|associati|consulting|services|industries|enterprises|ltda|eireli|sociedade|hospital|clinic|clinica|klinik|restaurant|hotel|foundation|stiftung|institute of|council|ministry|ministerium|gemeente|municipality)(?:\\.|,|$|\\s)|sp\\. z o\\.o|s\\.a\\.|s\\.l\\.|s\\.r\\.l|b\\.v\\.|gmbh|\\bco\\.`,
  "i"
);

export const titleScore = (text) => {
  const f = fold(text);
  let n = 0;
  for (const w of TITLE_LONG) if (f.includes(w)) n++;
  if (TITLE_SHORT.test(f)) n++;
  return n;
};
export const companyScore = (text) => (COMPANY_WORDS.test(fold(text)) ? 1 : 0);

const SCHOOL = stems(`university college school institute institut academy universitat hochschule fachhochschule gymnasium schule universite ecole lycee universidad instituto colegio escuela facultad universidade faculdade escola hogeschool universiteit universita politecnico istituto scuola liceo polytechnic faculty conservatory technische bootcamp`.split(/\s+/));
const COURSE = new RegExp(
  `\\b(?:b\\.?sc|m\\.?sc|b\\.?a|m\\.?a|b\\.?s|m\\.?s|b\\.?eng|m\\.?eng|bsn|llb|llm|mba|phd|ph\\.d|doctorate|bachelor|bachelors|master|masters|diploma|degree|diplom|licence|licenciatura|licenciado|grado|laurea|mestrado|licenciatura|abitur|honours|postgraduate|apprenticeship|certificate|baccalaureat|bac|bts|dut|magister|staatsexamen|bacharelato|mestre|doctorat|doutorado|tesis|thesis|major|minor|studium|studies|opleiding|laurea|specializzazione)\\b`,
  "i"
);
export const schoolScore = (text) => (SCHOOL.some((w) => fold(text).includes(w)) || /\bhigh\b/i.test(text) ? 1 : 0);
export const courseScore = (text) => (COURSE.test(fold(text)) ? 1 : 0);

// "London, UK", "Munich, Germany", "80331 München", "Remote". Locations have no field of their own.
const REMOTE = /^(?:remote|hybrid|on[ -]?site|home ?office|remoto|télétravail|teletrabajo|a distanza|thuiswerk)(?:\b|$)/i;
export function looksLikeLocation(text) {
  const t = text.trim();
  if (REMOTE.test(plain(t)) || /\((?:remote|hybrid|on-?site)\)/i.test(t)) return true;
  if (titleScore(t) || companyScore(t) || /\d{4}/.test(t) === false && t.split(/\s+/).length > 6) return false;
  if (/^\d{4,5}\s+\p{Lu}[\p{L}. '-]+$/u.test(t)) return true;
  return /^\p{Lu}[\p{L}.'’ -]+(?:,\s*\p{Lu}[\p{L}.'’ -]+){1,3}$/u.test(t) && t.split(/\s+/).length <= 6;
}

export const TABLE_HEAD = new Set(
  [
    "position", "title", "job title", "role", "company", "employer", "organisation", "organization", "period", "dates", "date", "duration", "school", "degree", "institution", "location",
    "stelle", "position", "arbeitgeber", "firma", "unternehmen", "zeitraum", "zeit", "poste", "entreprise", "employeur", "periode", "puesto", "cargo", "empresa", "empleador", "periodo", "fecha",
    "funcao", "empregador", "periodo", "functie", "bedrijf", "werkgever", "periode", "ruolo", "azienda", "datore di lavoro", "periodo",
  ].map((w) => plain(w))
);
