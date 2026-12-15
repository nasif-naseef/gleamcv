import { it } from "vitest";
import { gzipSync } from "node:zlib";
import { render } from "../lib/render.js";
import { extractText } from "../lib/text.js";
import { exampleText } from "../lib/examples.js";
import { parseResumeText } from "../lib/resume-file.js";

// Temporary: prints right-to-left PDFs and their text (to be removed).
it("debug rtl pages", async () => {
  for (const [mode, lang] of [["student", "ar"], ["developer", "ar"], ["professional", "fa"], ["professional", "he"]]) {
    const { resume: r } = parseResumeText(await exampleText(mode));
    r.theme.language = lang;
    r.info.subtitle = "مهندسة برمجيات";
    const job = r.experience.find((e) => e.postname) ?? r.projects.find((e) => e.projectName);
    if (job?.expdesc) job.expdesc = "قادت فريقًا من 5 مهندسين لبناء بيئة Payments API\nخفّضت زمن الاستجابة بنسبة 40% (من 2.5 ثانية)";
    const { pdf } = await render(r, { source: false });
    console.log(`RTLPDF ${mode}-${lang} ${gzipSync(pdf).toString("base64")}`);
    console.log(`RTLTEXT ${mode}-${lang} ${JSON.stringify((await extractText(pdf)).pages.join("\n---\n"))}`);
  }
}, 120000);
