// Realistic resumes for the template tools: four people, and the hard cases.
// Every person is a full resume (the app's own shape, through normalizeResume),
// so a template is judged on content like the real thing: names, dates, long
// bullets, numbers, a link or two. All invented.
import { normalizeResume } from "../../resume/model";

const base = (mode, info, rest) => normalizeResume({ mode, info, theme: { template: "auto" }, ...rest });

const lines = (...l) => l.join("\n");

export const PEOPLE = {
  // First job: school and projects come first.
  student: () =>
    base(
      "student",
      {
        name: "Lena Fischer", subtitle: "Mechanical engineering student", email: "lena.fischer@example.com", contact: "+49 30 5557 0142", address: "Berlin, Germany", linkedin: "linkedin.com/in/lenafischer",
        userdesc: "Third-year engineering student who likes taking things apart and writing down how they work. Looking for a summer internship in product development.",
      },
      {
        education: [{ school: "Technical University of Berlin", course: "BSc Mechanical Engineering", from: "2023", to: "2026", ach: lines("Grade average 1.6, top 10% of the year", "Thesis: a low-cost test rig for small wind turbine blades") }],
        projects: [
          { name: "Wind turbine test rig", link: "github.com/lenafischer/rig", tech: "SolidWorks, Arduino, Python", desc: "Designed and built a rig that measures the thrust of 3D-printed blades. Cut the cost of a test from 400 euros to 35." },
          { name: "Student Formula team: suspension", link: "", tech: "Ansys, MATLAB", desc: "Re-designed the rear suspension geometry for the 2025 car and tested it on the skidpad. Lap time improved by 0.4 seconds." },
        ],
        experience: [{ postname: "Workshop assistant", company: "TU Berlin Maker Space", from: "Oct 2024", to: "Present", expdesc: lines("Trained 60 students on laser cutters and lathes", "Wrote the safety checklist now used at every machine") }],
        skills: ["SolidWorks", "Ansys", "MATLAB", "Python", "3D printing", "Technical drawing", "German (native)", "English (C1)"],
        achievements: ["Deutschlandstipendium scholarship, 2024 and 2025", "Finalist, regional Jugend forscht engineering prize"],
        languages: [{ name: "German", level: "Native" }, { name: "English", level: "Fluent" }],
      }
    ),

  // Next job: experience first, one to two pages.
  pm: () =>
    base(
      "professional",
      {
        name: "Maya Okafor", subtitle: "Product Manager", email: "maya.okafor@example.com", contact: "+44 20 7946 0000", address: "London, UK", portfolio: "mayaokafor.example.com",
        userdesc: "Product manager with seven years of product work in B2B payments. I turn messy customer problems into small, shippable bets, and I measure what they changed.",
      },
      {
        experience: [
          { postname: "Senior Product Manager", company: "Ledgerwise", from: "Apr 2022", to: "Present", expdesc: lines("Own invoicing for 4,000 business customers across a team of eight engineers and two designers", "Cut failed payments by 31% by launching smart retries and card-updater, worth 1.2M pounds a year", "Replaced a quarterly roadmap with six-week bets reviewed against usage data") },
          { postname: "Product Manager", company: "Tillpoint", from: "Jun 2019", to: "Mar 2022", expdesc: lines("Launched self-serve onboarding; sign-up to first payment fell from 9 days to 2", "Ran 40+ customer interviews a quarter and fed them into a shared insight library") },
          { postname: "Business Analyst", company: "Northbank", from: "Sep 2017", to: "May 2019", expdesc: "Built the reporting that moved the payments team off spreadsheets" },
        ],
        education: [{ school: "University of Leeds", course: "BSc Economics", from: "2014", to: "2017", ach: "First-class honours" }],
        skills: ["Product discovery", "Roadmapping", "SQL", "Experiment design", "Payments", "Stakeholder management"],
        achievements: ["Product of the Year internal award, 2023", "Speaker, ProductTank London"],
        certificates: [{ name: "Pragmatic Product Management", link: "", certified: "Pragmatic Institute, 2021", desc: "" }],
      }
    ),

  // Long career: three pages at some looks.
  nurse: () => {
    const job = (postname, company, from, to, ...b) => ({ postname, company, from, to, expdesc: lines(...b) });
    return base(
      "professional",
      {
        name: "Grace Adeyemi-Clarke", subtitle: "Registered Nurse, intensive care", email: "grace.adeyemi@example.com", contact: "+1 617 555 0191", address: "Boston, Massachusetts",
        userdesc: "Critical care nurse with 22 years at the bedside and in charge roles. I keep calm units calm, train new nurses well, and write the protocols other wards copy.",
      },
      {
        experience: [
          job("Charge Nurse, Medical ICU", "St. Brigid's Medical Center", "2018", "Present", "Lead a team of 14 nurses and 3 aides on a 24-bed unit, every shift", "Rewrote the sepsis escalation protocol; time to antibiotics fell from 94 to 51 minutes", "Precept 6 new graduates a year; 5 of the last 6 stayed past two years", "Chair the unit's falls and pressure-injury review"),
          job("Senior Staff Nurse, Cardiac ICU", "St. Brigid's Medical Center", "2013", "2018", "Cared for post-surgical heart patients, including balloon pumps and ventilated patients", "Introduced a bedside handover checklist adopted by all four ICUs", "Named nurse for the hospital's first ECMO programme"),
          job("Staff Nurse, Intensive Care", "Northern General Hospital", "2008", "2013", "Cared for adults with multiple organ failure on a 20-bed unit", "Completed the critical care course with distinction", "Led the unit's move to electronic charting"),
          job("Staff Nurse, Surgical Ward", "Northern General Hospital", "2004", "2008", "Cared for 28 patients a shift after general and vascular surgery", "Acted as link nurse for wound care across the directorate"),
          job("Staff Nurse, Emergency Department", "Mercy Community Hospital", "2001", "2004", "Triaged up to 180 patients a day in a busy urban emergency department", "Trained in trauma nursing and paediatric life support"),
          job("Nursing Assistant", "Mercy Community Hospital", "1999", "2001", "Supported nurses on a medical ward while completing the nursing degree at night"),
        ],
        education: [
          { school: "Boston College", course: "MSN, Critical Care Nursing", from: "2010", to: "2012", ach: "Part time while working full time" },
          { school: "University of Massachusetts", course: "BSN, Nursing", from: "1997", to: "2001", ach: "" },
        ],
        certificates: [
          { name: "CCRN, Adult Critical Care", link: "", certified: "AACN, renewed 2023", desc: "" },
          { name: "ACLS and PALS instructor", link: "", certified: "American Heart Association", desc: "" },
          { name: "Trauma Nursing Core Course", link: "", certified: "Emergency Nurses Association", desc: "" },
        ],
        volunteering: [{ role: "Volunteer nurse", org: "Boston Free Clinic", from: "2015", to: "Present", desc: lines("One Saturday a month: blood pressure, diabetes and wound checks", "Train student volunteers in basic life support") }],
        skills: ["Ventilator management", "Haemodynamic monitoring", "Sepsis protocols", "Preceptorship", "Rota planning", "Family communication", "ECMO", "CRRT", "Epic charting"],
        languages: [{ name: "English", level: "Native" }, { name: "Yoruba", level: "Conversational" }],
        references: [{ name: "Dr Helen Park", relation: "Medical Director, MICU", email: "h.park@example.com", phone: "" }],
      }
    );
  },

  // Developer: projects and skills first.
  developer: () =>
    base(
      "developer",
      {
        name: "Arjun Nair", subtitle: "Software engineer, backend and infrastructure", email: "arjun@example.com", contact: "+1 415 555 0127", address: "Remote, UTC+1", github: "github.com/arjunnair", linkedin: "linkedin.com/in/arjunnair", portfolio: "arjun.example.dev",
        userdesc: "Backend engineer who likes boring, observable systems. Five years running payment and messaging services in Go and Postgres.",
      },
      {
        experience: [
          { postname: "Senior Software Engineer", company: "Relaycloud", from: "2022", to: "Present", expdesc: lines("Own the message-delivery service: 40,000 messages a second, p99 under 80 ms", "-30% p99 latency after the cache rewrite; moved 6 services from cron to a queue", "Run the on-call rota for 9 engineers and cut pages by half with better alerts") },
          { postname: "Software Engineer", company: "Paylane", from: "2019", to: "2022", expdesc: lines("Built the ledger service behind card payments in Go and Postgres", "Wrote the migration tool that moved 90 million rows with no downtime") },
        ],
        projects: [
          { name: "tinyqueue", link: "github.com/arjunnair/tinyqueue", tech: "Go, SQLite", desc: "A durable job queue in 900 lines. 1,800 stars; used in production by three companies I know of." },
          { name: "pgwatch-lite", link: "github.com/arjunnair/pgwatch-lite", tech: "Rust, Postgres", desc: "A tiny exporter that shows the five slowest queries per minute. Replaced an expensive monitoring plan at my last job." },
          { name: "Latency budgets", link: "arjun.example.dev/budgets", tech: "Writing", desc: "A conference talk and essay on setting latency budgets. 40,000 reads." },
        ],
        education: [{ school: "University of Waterloo", course: "BASc Computer Engineering", from: "2014", to: "2019", ach: "Co-op: Shopify, Stripe, a robotics start-up" }],
        skills: ["Go", "Postgres", "Rust", "Kafka", "Kubernetes", "Terraform", "Observability", "gRPC", "Python", "SQL"],
        achievements: ["Speaker, GopherCon 2024", "Maintainer of tinyqueue"],
      }
    ),
};

export const PEOPLE_IDS = Object.keys(PEOPLE);

// A tiny photo, as a PNG data URL (the only kind of picture the app keeps, model.js safePhoto), so no case fetches a picture from the web.
const PHOTO = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4AQMAAAADqqSRAAAABlBMVEXJ092El6iJ2hYlAAABI0lEQVR42u2U0W0DIQyGfzik8sgGuU5Sukk2yQodiVFuhHtspSjOg40xyUVFik7KQ5AQ951/wGAb4N1euU0ykiv29wetneyLLvzhechw1uyIqBi7BzAbDgCS4Si9chJN5blbyTYv20McYP8LALjyUH/DThcZ0zenxvR7M8diGdZTu6T/9BP0br6bvegi2/MXdYp5BXA2/Cu98lk0lS/1OJqPGZ92vyLb3+Wn2P/w81wZ0NLxiag3Uyc4EJE939F4LuVQC4K9JSL22ENTPyonLRLmY7uKSSPHCe41fTlI3sSkVk0QTsJROAon4dBValsr12M8yA89mCvwMC9BBrydMm/mS1BIm/aoEDftSSEM5f9sYUCfWxyfr9fJXBfgyt7vw227AseyQagHffwuAAAAAElFTkSuQmCC";

const clone = (r) => structuredClone(r);
const withInfo = (r, info) => ({ ...r, info: { ...r.info, ...info } });
const twelve = (r) => {
  const jobs = [];
  const at = ["Brightpath", "Cobalt Labs", "Dunmore & Co", "Everline", "Fieldstone", "Greycoat", "Harbourview", "Ironbridge", "Juniper Systems", "Kestrel", "Lumen", "Marlow Group"];
  for (let i = 0; i < 12; i++) {
    jobs.push({ postname: `${i % 3 === 0 ? "Senior " : ""}Operations Analyst ${i + 1}`, company: at[i], from: `${2025 - i * 2}`, to: i === 0 ? "Present" : `${2027 - i * 2}`, expdesc: `Ran the weekly reporting cycle for team ${i + 1}, and cut turnaround from five days to two\nTrained two colleagues to cover the work during leave` });
  }
  return { ...r, experience: jobs };
};

// Each case changes one thing about a base person (the product manager unless
// told otherwise). `lang` and `check` say how it is read back.
export const HARD_CASES = {
  "no-photo": (r) => withInfo(r, { photourl: "" }),
  photo: (r) => ({ ...withInfo(r, { photourl: PHOTO }), theme: { ...r.theme, photo: "round" } }),
  "long-name": (r) => withInfo(r, { name: "Maximiliana Alexandrina von Habsburg-Lothringen" }),
  "one-job": (r) => ({ ...r, experience: r.experience.slice(0, 1), education: [], skills: [], achievements: [], certificates: [] }),
  "twelve-jobs": twelve,
  "missing-dates": (r) => ({ ...r, experience: r.experience.map((e) => ({ ...e, from: "", to: "" })), education: r.education.map((e) => ({ ...e, from: "", to: "" })) }),
  "missing-company": (r) => ({ ...r, experience: r.experience.map((e, i) => (i === 1 ? { ...e, company: "" } : e)) }),
  "custom-section": (r) => ({
    ...r,
    custom: [{ id: "custom-talks", title: "Talks and writing", entries: [{ title: "Payments are a conversation", subtitle: "Money20/20 Europe", from: "2024", to: "", desc: "A 25-minute talk on retry design.\nRated 4.7 of 5 by 600 attendees." }, { title: "What we learned from 4,000 invoices", subtitle: "Company blog", from: "2023", to: "", desc: "" }] }],
    sections: { ...r.sections, added: [...r.sections.added], order: null },
  }),
  arabic: (r) => ({
    ...r,
    info: { ...r.info, name: "ليلى الأحمد", subtitle: "مديرة منتج", userdesc: "مديرة منتج بخبرة سبع سنوات في المدفوعات للشركات. أحوّل مشكلات العملاء إلى خطوات صغيرة قابلة للتنفيذ وأقيس أثرها.", address: "دبي، الإمارات" },
    theme: { ...r.theme, language: "ar" },
    experience: [
      { postname: "مديرة منتج أولى", company: "شركة الدفع الذكي", from: "2022", to: "الآن", expdesc: "قدت فريقًا من ثمانية مهندسين ومصممين\nخفضت المدفوعات الفاشلة بنسبة 31% في ستة أشهر" },
      { postname: "مديرة منتج", company: "بنك الخليج", from: "2018", to: "2022", expdesc: "أطلقت خدمة التسجيل الذاتي للعملاء\nأجريت أكثر من 40 مقابلة مع العملاء كل ربع سنة" },
    ],
    education: [{ school: "جامعة الإمارات", course: "بكالوريوس الاقتصاد", from: "2013", to: "2017", ach: "" }],
    skills: ["إدارة المنتجات", "تحليل البيانات", "SQL", "تجارب المنتج", "التواصل"],
  }),
  german: (r) => ({
    ...r,
    info: { ...r.info, name: "Jörg Müller-Süßmilch", subtitle: "Produktmanager für Zahlungsverkehr", address: "München, Deutschland", userdesc: "Produktmanager mit sieben Jahren Erfahrung im Firmenkundengeschäft. Ich verwandle unübersichtliche Kundenprobleme in kleine, lieferbare Schritte." },
    theme: { ...r.theme, language: "de" },
    experience: [
      { postname: "Leiter Produktentwicklung Zahlungsverkehr", company: "Süddeutsche Handelsbank AG", from: "04/2022", to: "heute", expdesc: "Verantwortlich für die Rechnungsstellung von 4.000 Geschäftskunden\nFehlgeschlagene Zahlungen um 31 % gesenkt durch intelligente Wiederholungsversuche" },
      { postname: "Produktmanager", company: "Zahlungsdienste Müller & Söhne GmbH", from: "06/2019", to: "03/2022", expdesc: "Selbstbedienungs-Onboarding eingeführt; die Anmeldung bis zur ersten Zahlung sank von 9 auf 2 Tage" },
    ],
    education: [{ school: "Ludwig-Maximilians-Universität München", course: "Diplom Volkswirtschaftslehre", from: "2012", to: "2017", ach: "Note 1,5" }],
    skills: ["Produktentdeckung", "Roadmap-Planung", "SQL", "Experimentdesign", "Zahlungsverkehr", "Stakeholder-Management"],
  }),
  // An entry with no job title prints under its company; one with nothing but a description still prints.
  "no-title": (r) => ({
    ...r,
    experience: [
      ...r.experience.slice(0, 1),
      { ...r.experience[1], postname: "" },
      { postname: "", company: "", from: "", to: "", expdesc: "A note with no title, company or dates, kept because it has text." },
      ...r.experience.slice(2),
    ],
    education: [{ school: "", course: "BSc Economics", from: "", to: "", ach: "" }, ...r.education],
  }),
  // A bullet that starts with a minus sign keeps it; a dash or star followed by a space is a marker.
  "minus-bullet": (r) => ({ ...r, experience: r.experience.map((e, i) => (i === 0 ? { ...e, expdesc: "-30% p99 latency after the cache rewrite\n- A bullet typed with a dash and a space\n+12% conversion after the redesign" } : e)) }),
  "twenty-skills": (r) => ({ ...r, skills: ["Product discovery", "Roadmapping", "SQL", "Experiment design", "Payments", "Stakeholder management", "A/B testing", "User interviews", "Pricing", "Analytics", "Figma", "Jira", "Amplitude", "Mixpanel", "OKRs", "Go-to-market", "Data storytelling", "Prioritisation", "API products", "Regulatory basics"] }),
};
export const CASE_IDS = Object.keys(HARD_CASES);

export const caseResume = (id, person = "pm") => HARD_CASES[id](clone(PEOPLE[person]()));
