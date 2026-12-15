import { it } from "vitest";
import { render } from "../lib/render.js";
import { extractText } from "../lib/text.js";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { exampleText } from "../lib/examples.js";
import { parseResumeText } from "../lib/resume-file.js";

// Temporary: prints what pdf.js reads from an Arabic page.
it("debug rtl text", async () => {
  const { resume: r } = parseResumeText(await exampleText("student"));
  r.theme.language = "ar";
  const { pdf } = await render(r, { source: false });
  const { pages } = await extractText(pdf);
  console.log("RTLDEBUG-TEXT " + JSON.stringify(pages[0].slice(0, 1500)));
  const doc = await getDocument({ data: new Uint8Array(pdf), useSystemFonts: false, disableFontFace: true, verbosity: 0 }).promise;
  const { items } = await (await doc.getPage(1)).getTextContent();
  console.log("RTLDEBUG-ITEMS " + JSON.stringify(items.slice(0, 60).map((i) => [i.str, i.dir, Math.round(i.transform[4]), Math.round(i.transform[5]), i.hasEOL])));
}, 60000);
