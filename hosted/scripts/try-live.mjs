// Tries a deployed hosted server the way a person in a web chat would: lists
// the tools, builds a realistic resume (and an Arabic one), checks it against a
// job ad, deals and applies style ideas, exports it, then opens each share link
// on the live site, prints it to PDF as the site's Print button does, and reads
// the PDF back. Needs Chrome and the engine build (npm run build:engine).
//   node hosted/scripts/try-live.mjs https://shortlist-resume-mcp.<subdomain>.workers.dev out-dir
// Every person in it is fictional. Exits non-zero if anything failed; the
// report (report.md), PDFs and screenshots go to out-dir either way.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { launchBrowser } from "../../engine/lib/browser.js";
import { extractText, listFonts, countPdfPages } from "../../engine/lib/text.js";
import { analyze } from "../../engine/lib/ats.js";
import { normalizeResume } from "../../engine/dist/model.js";

const base = (process.argv[2] || "").replace(/\/+$/, "");
const out = process.argv[3] || "try-live-out";
if (!/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)[:/])/.test(base + "/")) {
  console.error("Usage: node hosted/scripts/try-live.mjs https://<worker address> [out-dir]");
  process.exit(2);
}
await mkdir(out, { recursive: true });

const report = [];
const failures = [];
const note = (line) => {
  report.push(line);
  console.log(line);
};
const check = (cond, what, detail = "") => {
  note(`${cond ? "- ok" : "- FAIL"}: ${what}${detail ? ` (${detail})` : ""}`);
  if (!cond) failures.push(what);
  return cond;
};

let id = 0;
async function rpc(method, params) {
  const res = await fetch(`${base}/mcp`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, ...(params ? { params } : {}) }),
  });
  if (!res.ok) throw new Error(`${method}: HTTP ${res.status} ${await res.text()}`);
  const body = await res.json();
  if (body.error) throw new Error(`${method}: ${JSON.stringify(body.error)}`);
  return body.result;
}
async function call(name, args) {
  const r = await rpc("tools/call", { name, arguments: args });
  const text = r.content?.[0]?.text ?? "";
  if (r.isError) throw new Error(`${name}: ${text}`);
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
async function step(title, fn) {
  note(`\n### ${title}`);
  try {
    return await fn();
  } catch (error) {
    check(false, title, error.message.slice(0, 300));
    return undefined;
  }
}

// A realistic resume, as a chat would write it after reading resume_format.
const daniel = {
  mode: "professional",
  info: {
    name: "Daniel Reyes",
    subtitle: "Data Analyst",
    userdesc:
      "Data analyst with five years in retail and logistics. I build the dashboards and models that operations teams use every day, and I explain them in plain words. Looking for a team that ships decisions, not just reports.",
    email: "daniel.reyes@example.com",
    contact: "+1 512 555 0147",
    address: "Austin, TX",
    github: "github.com/dreyes-example",
    linkedin: "linkedin.com/in/daniel-reyes-example",
    portfolio: "",
    photourl: "",
  },
  experience: [
    {
      postname: "Senior Data Analyst",
      company: "Northwind Grocers",
      from: "Mar 2023",
      to: "Present",
      expdesc:
        "Own demand forecasting for 140 stores; cut fresh-produce waste by **18%** in the first year.\nBuilt the weekly operations dashboard in Looker that 60 store managers open every Monday.\nMoved nightly reporting from spreadsheets to dbt and BigQuery, saving 12 analyst hours a week.",
    },
    {
      postname: "Data Analyst",
      company: "Lonestar Freight",
      from: "Jun 2020",
      to: "Feb 2023",
      expdesc:
        "Modelled delivery times with Python and SQL; on-time rate rose from 87% to 94%.\nRan A/B tests on route planning with the dispatch team.",
    },
  ],
  education: [{ school: "University of Texas at Austin", course: "BS Statistics", from: "2016", to: "2020", ach: "Minor in Computer Science" }],
  skills: ["SQL", "Python", "dbt", "BigQuery", "Looker", "Forecasting", "A/B testing", "Stakeholder communication"],
  certificates: [{ name: "Google Data Analytics Certificate", link: "", certified: "Google", desc: "2021" }],
  achievements: ["Northwind Grocers Ops Partner of the Year 2024"],
  theme: { paper: "letter" },
};

// The same kind of resume written in Arabic, with Arabic headings.
const layla = {
  mode: "professional",
  info: {
    name: "ليلى حداد",
    subtitle: "مهندسة برمجيات",
    userdesc: "مهندسة برمجيات بخبرة ست سنوات في تطبيقات الويب والدفع الإلكتروني. أحب تحويل المشكلات المعقدة إلى حلول بسيطة وقابلة للقياس.",
    email: "layla.haddad@example.com",
    contact: "+971 4 555 0199",
    address: "دبي، الإمارات",
    github: "github.com/layla-example",
    linkedin: "",
    portfolio: "",
    photourl: "",
  },
  experience: [
    {
      postname: "مهندسة برمجيات أولى",
      company: "شركة الواحة للمدفوعات",
      from: "2022",
      to: "الآن",
      expdesc: "قدت فريقاً من خمسة مهندسين لبناء بوابة الدفع الجديدة.\nخفضت زمن الاستجابة بنسبة 40% باستخدام React وNode.js.",
    },
    {
      postname: "مطورة واجهات",
      company: "استوديو نخلة",
      from: "2019",
      to: "2022",
      expdesc: "بنيت تطبيقات ويب تدعم العربية والإنجليزية لأكثر من عشرين عميلاً.",
    },
  ],
  education: [{ school: "جامعة الشارقة", course: "بكالوريوس علوم الحاسوب", from: "2015", to: "2019", ach: "مرتبة الشرف" }],
  skills: ["JavaScript", "React", "Node.js", "PostgreSQL", "تصميم واجهات"],
  certificates: [],
  achievements: [],
  theme: { language: "ar" },
};

const AD = `Senior Data Analyst, Retail Operations. You will own forecasting and reporting for our store network.
Must have: SQL, Python, dbt, Snowflake, Tableau or Looker, forecasting, A/B testing.
Nice to have: Airflow, experience presenting to store and regional managers. Forecasting accuracy matters to us.`;

const looks = []; // [label, resume] to print

const init = await step("Connect", async () => {
  const r = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "shortlist-try-live", version: "1" } });
  check(r.serverInfo?.name === "shortlist", "the server answers initialize", `${r.serverInfo?.title} ${r.serverInfo?.version}`);
  check(Boolean(r.instructions?.includes("share_link")), "it tells the chat how to work (instructions)");
  return r;
});
if (!init) process.exitCode = 1;

await step("Tools, prompts and the format", async () => {
  const { tools } = await rpc("tools/list");
  check(tools.length >= 9, `tools/list has ${tools.length} tools`, tools.map((t) => t.name).join(", "));
  const { prompts } = await rpc("prompts/list");
  check(prompts.length >= 4, `prompts/list has ${prompts.length} prompts`, prompts.map((p) => p.name).join(", "));
  const p = await rpc("prompts/get", { name: "tailor_resume", arguments: { job_ad: AD } });
  check(p.messages?.[0]?.content?.text.includes("match_job_ad"), "the tailor_resume prompt fills in the job ad");
  const fmt = await call("resume_format", {});
  check(typeof fmt === "string" ? fmt.length > 2000 : Boolean(fmt), "resume_format describes the file");
  const res = await rpc("resources/read", { uri: "shortlist://format" });
  check(res.contents?.[0]?.text?.length > 2000, "the format resource reads");
  const ex = await call("example_resume", { mode: "developer" });
  check(Boolean(ex.resume?.info?.name || ex.info?.name), "example_resume gives a developer example");
});

await step("Build and check a realistic resume", async () => {
  const v = await call("validate_resume", { resume: daniel });
  check(v.ok === true && v.changes.length === 0, "the resume validates with nothing dropped", JSON.stringify(v.changes).slice(0, 300));
  const bad = await call("validate_resume", { resume: { ...daniel, theme: { template: "no-such-look", size: "huge" }, hobbies: "chess" } });
  check(bad.changes.length >= 2, "validate_resume lists what the app would drop or change", `${bad.changes.length} listed`);
  const m = await call("match_job_ad", { resume: daniel, ad: AD });
  const missing = JSON.stringify(m);
  check(/Snowflake/.test(missing), "match_job_ad finds what the ad wants and the resume lacks (Snowflake)");
  note(`  match: ${missing.slice(0, 400)}`);
  const text = await call("export_resume", { resume: daniel, format: "text" });
  check(typeof text === "string" && text.includes("Daniel Reyes") && text.includes("• "), "export_resume gives plain text with bullets");
  await writeFile(join(out, "daniel-reyes.txt"), String(text));
  const jr = await call("export_resume", { resume: daniel, format: "jsonresume" });
  check(jr.basics?.name === "Daniel Reyes" && jr.work?.length === 2, "export_resume gives JSON Resume");
  looks.push(["daniel-as-written", "As written (template auto, Letter paper)", daniel]);
});

await step("Style ideas", async () => {
  const hand = await call("deal_styles", { seed: "try-live", mode: "professional" });
  const cards = hand.cards ?? [];
  check(cards.length === 5, `deal_styles deals five looks`, cards.map((c) => `${c.role}:${c.template}`).join(", "));
  check(cards.every((c) => c.label && c.thesis && c.risk), "every card has a label, a thesis and a risk");
  const again = await call("deal_styles", { seed: "try-live", mode: "professional" });
  check(JSON.stringify(again) === JSON.stringify(hand), "the same seed deals the same hand");
  const pick = cards.find((c) => c.role === "pick") ?? cards[0];
  const picked = await call("apply_style", { resume: daniel, card: pick });
  const pickedResume = picked;
  check(pickedResume.theme?.template === pick.template, `apply_style puts the pick on (${pick.template})`);
  const v1 = await call("validate_resume", { resume: pickedResume });
  check(v1.changes.length === 0, "the restyled resume still validates", JSON.stringify(v1.changes).slice(0, 200));
  looks.push(["daniel-pick", `Shortlist's pick: ${pick.label} (${pick.template})`, pickedResume]);

  const challenger = cards.find((c) => c.role === "challenger") ?? cards[1];
  const changed = await call("apply_style", { resume: daniel, card: challenger, change: "darker, in a serif, roomier" });
  const { unusedChangeWords: _u, ...changedResume } = changed;
  check(!changed.unusedChangeWords?.length, `apply_style takes plain-words changes on a challenger (${challenger.template})`, changed.unusedChangeWords?.join(", "));
  looks.push(["daniel-challenger-darker-serif", `Challenger ${challenger.label}, darker, in a serif`, changedResume]);

  const reroll = await call("deal_styles", {
    seed: hand.seed ?? "try-live",
    round: 2,
    register: "bolder",
    steer: "warmer, two columns, fits on one page, sparkly",
    exclude: cards.map((c) => c.code).filter(Boolean),
    mode: "professional",
  });
  const rcards = reroll.cards ?? [];
  check(rcards.length === 5, "a bolder re-roll deals five new looks", rcards.map((c) => c.template).join(", "));
  check(!rcards.some((c) => c.role !== "usual" && cards.some((o) => o.code === c.code)), "the re-roll repeats none of the first hand (the usual stays as the baseline)");
  check(Boolean(reroll.ask), "by the third deal it asks what is missing", reroll.ask);
  check((reroll.unknown ?? []).includes("sparkly"), "words it can't use come back in unknown", JSON.stringify(reroll.unknown));
  const bold = rcards.find((c) => c.role === "dealt") ?? rcards[0];
  const boldResume = await call("apply_style", { resume: daniel, card: bold });
  looks.push(["daniel-bolder-reroll", `Bolder re-roll: ${bold.label} (${bold.template})`, boldResume]);
});

await step("Templates", async () => {
  const list = await call("list_templates", {});
  check(Array.isArray(list) && list.length >= 12, `list_templates lists ${list.length} templates`);
  const twoCol = list.find((t) => t.id === "sidebar") ?? list.find((t) => /two|panel|narrow (left|right) column/i.test(t.summary ?? ""));
  if (twoCol) looks.push(["daniel-two-column", `Two-column template: ${twoCol.label ?? twoCol.id} (${twoCol.id})`, { ...daniel, theme: { ...daniel.theme, template: twoCol.id } }]);
});

await step("Arabic resume", async () => {
  const v = await call("validate_resume", { resume: layla });
  check(v.ok === true && v.changes.length === 0, "the Arabic resume validates", JSON.stringify(v.changes).slice(0, 200));
  const text = await call("export_resume", { resume: layla, format: "text" });
  check(String(text).includes("ليلى حداد"), "plain-text export keeps the Arabic");
  await writeFile(join(out, "layla-haddad.txt"), String(text));
  looks.push(["layla-arabic", "Arabic (language ar, right to left)", layla]);
  const hand = await call("deal_styles", { seed: "عربي", mode: "professional", steer: "serif" });
  const card = (hand.cards ?? [])[0];
  const styled = await call("apply_style", { resume: layla, card });
  check(styled.theme?.language === "ar", "a style idea keeps the page language", styled.theme?.language);
  looks.push(["layla-arabic-styled", `Arabic with a style idea: ${card.label} (${card.template})`, styled]);
});

// Prints a share link as the site's Print / PDF button does: only the resume,
// on the resume's paper, with the 12mm margins the app's print style uses.
async function printShare(browser, url, paper) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${new URL(r.url()).pathname}`));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForSelector(".shared-page .resume", { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const shot = await page.screenshot({ fullPage: true });
  await page.addStyleTag({
    content: `@media print { .shared-bar { display: none !important } .shared-page { padding: 0 !important; display: block !important } @page { size: ${paper === "letter" ? "letter" : "A4"}; margin: 12mm 0 } }`,
  });
  await page.emulateMedia({ media: "print" });
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  const note = await page.locator(".shared-note").textContent();
  await context.close();
  return { pdf, shot, errors, note };
}

const browser = await launchBrowser();
note(`\n### Open each look from its share link on the live site, print it and read the PDF back (browser: ${browser.source})`);
for (const [slug, label, resume] of looks) {
  try {
    const share = await call("share_link", { resume });
    check(share.safe !== false, `${label}: share link fits in a chat (${share.url.length} characters)`);
    const paper = resume.theme?.paper === "letter" ? "letter" : "a4";
    const { pdf, shot, errors, note: bar } = await printShare(browser, share.url, paper);
    await writeFile(join(out, `${slug}.pdf`), pdf);
    await writeFile(join(out, `${slug}.png`), shot);
    check(errors.length === 0, `${label}: the site opens it without errors`, errors.join("; "));
    const pages = await countPdfPages(pdf);
    const { pages: text } = await extractText(pdf);
    const fonts = await listFonts(pdf);
    const all = text.join("\n");
    const name = resume.info.name;
    check(all.includes(name), `${label}: the PDF opens and reads back, ${pages} page(s)`, `${bar?.trim()}`);
    if (resume.theme?.language === "ar") {
      check(all.includes("مهندسة برمجيات") && all.includes("شركة الواحة للمدفوعات") && all.includes("2019 – 2022"), `${label}: Arabic reads back in reading order`, all.split("\n").slice(0, 4).join(" | "));
    }
    const ats = analyze(normalizeResume(resume), { pages: text, fonts, pageCount: pages });
    const bad = ats.checks.filter((c) => c.status === "fail");
    check(bad.length === 0, `${label}: ATS read-back finds no failures`, bad.map((c) => `${c.title}: ${c.detail}`).join("; ") || `${ats.checks.filter((c) => c.status === "warn").length} warnings`);
    await writeFile(join(out, `${slug}.txt.from-pdf`), all);
  } catch (error) {
    check(false, `${label}: print and read back`, error.message.slice(0, 300));
  }
}
await browser.close();

note(`\n${failures.length ? `${failures.length} thing(s) failed:\n${failures.map((f) => `- ${f}`).join("\n")}` : "Everything worked."}`);
await writeFile(join(out, "report.md"), `# Trying ${base}/mcp\n\n${new Date().toISOString()}\n${report.join("\n")}\n`);
if (failures.length) process.exitCode = 1;
