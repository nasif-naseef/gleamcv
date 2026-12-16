// `shortlist-resume doctor`: checks that this machine can print resumes.
// Each check is {name, status: "pass" | "fail", detail, fix?}.
import { launchBrowser } from "./browser.js";
import { exampleText } from "./examples.js";
import { parseResumeText } from "./resume-file.js";
import { render } from "./render.js";
import { SCRIPTS, hasSystemFont } from "./scripts.js";

const NODE_MIN = 20;

export async function doctor({ launch = launchBrowser } = {}) {
  const checks = [];
  const major = Number.parseInt(process.versions.node, 10);
  checks.push(
    major >= NODE_MIN
      ? { name: "Node.js", status: "pass", detail: `Node ${process.versions.node}` }
      : { name: "Node.js", status: "fail", detail: `Node ${process.versions.node}`, fix: `Install Node ${NODE_MIN} or newer.` }
  );

  let browserOk = false;
  try {
    const browser = await launch();
    checks.push({ name: "Browser", status: "pass", detail: `${browser.source} ${browser.version()}` });
    await browser.close();
    browserOk = true;
  } catch (error) {
    const [first, ...rest] = error.message.split("\n");
    checks.push({ name: "Browser", status: "fail", detail: first, fix: rest.join("\n") });
  }

  if (browserOk) {
    try {
      const { resume } = parseResumeText(await exampleText("professional"));
      const result = await render(resume);
      checks.push(
        result.match
          ? { name: "Print", status: "pass", detail: `Example resume printed: ${result.pages} page, matching the preview` }
          : {
              name: "Print",
              status: "fail",
              detail: `The PDF has ${result.pages} pages but the preview shows ${result.previewPages}.`,
              fix: "Please report this with your browser's name and version.",
            }
      );
    } catch (error) {
      checks.push({ name: "Print", status: "fail", detail: error.message.split("\n")[0], fix: "Please report this with the full message." });
    }
  }

  // Fonts for scripts the bundled ones don't cover: optional, so only a note.
  const missing = [];
  for (const s of SCRIPTS) if ((await hasSystemFont(s.lang)) === false) missing.push(s);
  if (missing.length) {
    checks.push({
      name: "Fonts",
      status: "warn",
      detail: `No font found for ${missing.map((s) => s.name).join(", ")}. A resume in those scripts prints empty boxes here; others print fine.`,
      fix: `Install ${[...new Set(missing.map((s) => s.fonts))].join(" and ")} if you write in them.`,
    });
  }
  return { ok: checks.every((c) => c.status !== "fail"), checks };
}
