import { it } from "vitest";
import { readFile, readdir } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { launchBrowser } from "../lib/browser.js";
import { render } from "../lib/render.js";
import { extractText } from "../lib/text.js";
import { exampleText } from "../lib/examples.js";
import { parseResumeText } from "../lib/resume-file.js";

// Temporary: prints PDFs Chrome makes from Arabic text in candidate fonts (to be removed).
const dump = (label, pdf) => console.log(`RTLPDF ${label} ${gzipSync(pdf).toString("base64")}`);
const TEXT = "التعليم الخبرة المهنية المهارات باستخدام مهندسة برمجيات قادت فريقًا من 5 مهندسين خفّضت زمن الاستجابة بنسبة 40% درجة خارج";

it("debug rtl fonts", async () => {
  const dir = new URL("./tmp-fonts/", import.meta.url);
  const browser = await launchBrowser();
  try {
    for (const file of await readdir(dir)) {
      const data = (await readFile(new URL(file, dir))).toString("base64");
      const page = await browser.newPage();
      await page.setContent(`<!doctype html><html lang="ar" dir="rtl"><style>@font-face{font-family:T;src:url(data:font/woff2;base64,${data}) format("woff2")}body{font-family:T,sans-serif;font-size:14px}</style><h2>التعليم</h2><p>${TEXT}</p></html>`);
      await page.evaluate(() => document.fonts.ready);
      const pdf = await page.pdf();
      dump(file, pdf);
      console.log("RTLTEXT " + file + " " + JSON.stringify((await extractText(pdf)).pages[0]));
      await page.close();
    }
  } finally {
    await browser.close();
  }
  const { resume: r } = parseResumeText(await exampleText("student"));
  r.theme.language = "ar";
  r.info.subtitle = "مهندسة برمجيات";
  const { pdf } = await render(r, { source: false });
  dump("app-student", pdf);
  console.log("RTLTEXT app " + JSON.stringify((await extractText(pdf)).pages[0].slice(0, 2000)));
}, 120000);
