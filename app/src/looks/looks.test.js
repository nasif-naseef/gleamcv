import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LOOKS, LOOK_IDS, looksOfTier } from "./index";
import { FACES, FACE_FAMILIES } from "./faces";
import { FITS, PARTS, PART_KINDS, TIERS, headInMain, pageRule, partIds } from "./parts";
import { nameSize } from "./attrs";
import { bodyPoints, defineLook, headFont, lookProblems } from "./record";
import { lintFinish, scopeFinish } from "./scope";
import { facesCss } from "./tools/faces-css.mjs";
import { DEFAULT_PALETTE, FONT_OPTIONS, normalizeResume } from "../resume/model";
import { GALLERY_IDS, LEGACY_IDS, TEMPLATES, TEMPLATE_IDS, getTemplate, isLegacy, lookForAudience } from "../resume/templates";
import { restyle, templateStyle } from "../resume/styles";


const ROOT = process.cwd().replace(/\/app$/, "");
// CSS is stubbed out of imports in tests, so the files are read as text.
const text = (path) => readFileSync(join(ROOT, "app/src", path), "utf8");
const fontsCss = text("fonts/looks.css");

describe("template records", () => {
  // One list of every problem in every record, so one bad template does not hide the others.
  it("every record is sound: parts that exist and fit together, fonts, colours, words", () => {
    expect(LOOKS.flatMap(lookProblems)).toEqual([]);
  });

  it("ids and names are unique, and no id was used by an old template", () => {
    expect(new Set(LOOK_IDS).size).toBe(LOOK_IDS.length);
    expect(new Set(LOOKS.map((l) => l.name)).size).toBe(LOOKS.length);
    for (const id of LOOK_IDS) expect(LEGACY_IDS).not.toContain(id);
  });

  it("no two templates share the same head, body, section and entry", () => {
    const seen = new Map();
    for (const l of LOOKS) {
      const key = [l.head, l.body, l.section, l.entry].join("/");
      expect(seen.get(key), `${l.id} repeats ${seen.get(key)}`).toBeUndefined();
      seen.set(key, l.id);
    }
  });

  it("starts with the six: Quiet, Masthead, Margin, Band, Route, Headline", () => {
    expect(LOOK_IDS.slice(0, 6)).toEqual(["quiet", "masthead", "margin", "band", "route", "headline"]);
    expect(looksOfTier("safe").length + looksOfTier("middle").length + looksOfTier("daring").length).toBe(LOOKS.length);
  });

  it("defineLook sets the layout from the body", () => {
    expect(TEMPLATES.quiet.layout).toBe("single");
    expect(TEMPLATES.margin.layout).toBe("two-column");
    expect(TEMPLATES.margin.side).toContain("skills");
  });

  it("flags what is wrong with a bad record, in plain words", () => {
    const good = LOOKS[0];
    const bad = { ...good, head: "nope", fits: [], colours: good.colours.slice(0, 5), tier: "wild" };
    const text = lookProblems(bad).join("\n");
    expect(text).toMatch(/head "nope" is not a part/);
    expect(text).toMatch(/fits needs/);
    expect(text).toMatch(/six colour pairs/);
    expect(text).toMatch(/tier must be/);
    expect(lookProblems({ ...good, colours: [["#aaaaaa", "#bbbbbb"], ...good.colours.slice(1)] }).join()).toMatch(/under 4.5:1/);
    expect(lookProblems({ ...good, body: "side-end", entry: "route" }).join()).toMatch(/width of a full page column/);
    expect(lookProblems({ ...good, summary: "Too short." }).join()).toMatch(/summary/);
  });

  it("the heading face is the pair's, else the body face", () => {
    const quiet = LOOKS[0];
    expect(headFont(quiet, "IBM Plex Sans")).toBe("Source Serif 4");
    expect(headFont(quiet, "Georgia")).toBe("Georgia");
  });

  it("text can be made smaller and stay at 9.5pt or more only from 13.7px", () => {
    expect(bodyPoints({ size: 13.8 }, "small")).toBeGreaterThanOrEqual(9.5);
    expect(bodyPoints({ size: 13.6 }, "small")).toBeLessThan(9.5);
    expect(bodyPoints({ size: 13.4 }, "medium")).toBeCloseTo(10.05, 1);
  });
});

describe("parts", () => {
  const css = Object.fromEntries(Object.entries({ head: "heads", body: "bodies", section: "sections", entry: "entries", tags: "tags", bullet: "bullets" }).map(([k, f]) => [k, text(`looks/parts/${f}.css`)]));

  it("has about the planned number of each part, each with a sentence", () => {
    expect(Object.fromEntries(PART_KINDS.map((k) => [k, partIds(k).length]))).toEqual({ head: 14, body: 6, section: 10, entry: 10, tags: 8, bullet: 6 });
    for (const k of PART_KINDS) for (const [id, about] of Object.entries(PARTS[k])) expect(about, `${k} ${id}`).toMatch(/^[A-Z].+\.$/);
  });

  it("every part has CSS, and every CSS rule names a part that exists", () => {
    for (const k of PART_KINDS) {
      for (const id of partIds(k)) expect(css[k], `${k} ${id}`).toContain(`[data-${k}="${id}"]`);
      const used = [...css[k].matchAll(new RegExp(`\\[data-${k}="([a-z-]+)"\\]`, "g"))].map((m) => m[1]);
      for (const id of used) expect(partIds(k), `${k} ${id}`).toContain(id);
    }
  });

  it("the parts' CSS uses logical properties only, and no !important", () => {
    for (const k of PART_KINDS) {
      expect(css[k], k).not.toMatch(/!important/);
      for (const m of css[k].matchAll(/(?:^|[;{\s])((?:margin|padding)-(?:left|right|top|bottom)|border-(?:left|right|top|bottom)(?:-[a-z]+)?|text-align:\s*(?:left|right)|float:)/g)) {
        throw new Error(`${k}: physical property ${m[1]}`);
      }
    }
  });

  it("bodies that bring the head inside the main column are the ones with a side column from the top", () => {
    expect(["tint", "split"].every(headInMain)).toBe(true);
    expect(["one", "rail", "side-end", "side-start"].some(headInMain)).toBe(false);
  });

  it("a head that colours the top of the page gets a first page with no top margin; the others keep theirs", () => {
    expect(pageRule({ head: "band" })).toBe("@page :first { margin-block-start: 0; }");
    expect(pageRule({ head: "plain" })).toBe("");
    expect(LOOKS.filter((l) => pageRule(l)).map((l) => l.head)).toEqual(LOOKS.filter((l) => l.head === "band").map((l) => l.head));
  });

  it("never lets the browser fake a bold, which prints as Type 3 glyphs without spaces", () => {
    expect(text("looks/parts/base.css")).toMatch(/\.resume--look \{[^}]*font-synthesis-weight: none/);
  });

  it("sizes the name by its length, with a middle size only the headline head uses", () => {
    expect([nameSize("Maya Okafor"), nameSize("Grace Adeyemi-Clarke"), nameSize("x".repeat(28)), nameSize("x".repeat(40))]).toEqual([undefined, "mid", "long", "xlong"]);
    const heads = text("looks/parts/heads.css");
    expect(heads.match(/\[data-name="mid"\]/g)).toHaveLength(1);
    expect(heads).toMatch(/\[data-head="headline"\]\[data-name="mid"\]/);
  });

  it("every fit and tier the records use is a known one", () => {
    for (const l of LOOKS) {
      expect(TIERS).toContain(l.tier);
      for (const f of l.fits) expect(FITS[f]).toBeTruthy();
    }
  });
});

describe("finishing CSS", () => {
  const families = FACE_FAMILIES;
  it("is wrapped in the template's own selector", () => {
    expect(scopeFinish("quiet", "--l-pad: 66px;")).toBe('.resume.resume--look[data-look="quiet"] {\n--l-pad: 66px;\n}');
    expect(scopeFinish("quiet", "  ")).toBe("");
  });

  it("accepts a clean finish", () => {
    expect(lintFinish(`--l-pad: 60px; .r-name { font-size: 40px; margin-inline-start: -3px; } .r-skills::before { content: ""; position: absolute; }`, { families })).toEqual([]);
  });

  it("refuses physical properties, global selectors, printed text, loose positioning and wide tracking", () => {
    const bad = (css) => lintFinish(css, { families }).join(" | ");
    expect(bad(".r-name { margin-left: 4px; }")).toMatch(/margin-left is physical/);
    expect(bad(".r-name { text-align: right; }")).toMatch(/physical/);
    expect(bad(".r-name { left: 0; }")).toMatch(/left is physical/);
    expect(bad("body .r-name { color: red; }")).toMatch(/reaches outside/);
    expect(bad(":root { --a: 1; }")).toMatch(/reaches outside/);
    expect(bad(".r-name::before { content: 'Hi'; }")).toMatch(/print text/);
    expect(bad(".r-name { position: absolute; }")).toMatch(/text order/);
    expect(bad(".r-name { position: fixed; }")).toMatch(/not allowed/);
    expect(bad(".r-name { text-transform: uppercase; }")).toMatch(/words the person typed/);
    expect(bad(".r-heading { text-transform: uppercase; }")).toBe("");
    expect(bad(".r-heading { letter-spacing: 0.2em; }")).toMatch(/0.08em/);
    expect(bad(".r-name { color: red !important; }")).toMatch(/!important/);
    expect(bad("@import url(x.css);")).toMatch(/@import/);
    expect(bad(".r-name { background: url(https://x.test/a.png); }")).toMatch(/web/);
    expect(bad(".r-name { font-family: Comic Sans; }")).toMatch(/not one of the bundled/);
    expect(bad(".r-name { color: red; } }")).toMatch(/closing brace/);
    expect(bad(".r-name { color: red; ")).toMatch(/not closed/);
    // A bare declaration, outside any rule, is checked too.
    expect(bad("--l-pad: 50px; margin-left: 10px;")).toMatch(/margin-left is physical/);
    expect(bad("--l-pad: 50px; letter-spacing: 0.2em;")).toMatch(/wider than 0.08em/);
    expect(lintFinish("--l-pad: 66px;", { families })).toEqual([]);
  });

  it("every template's finish passes", () => {
    expect(LOOKS.flatMap((l) => lintFinish(l.css, { families }).map((p) => `${l.id}: ${p}`))).toEqual([]);
  });
});

describe("faces", () => {
  it("is 17 static faces, each with a licence text, and the pairs use only these", () => {
    expect(FACES).toHaveLength(17);
    const licences = readdirSync(join(ROOT, "app/src/fonts"));
    for (const f of FACES) expect(licences, f.family).toContain(`OFL-${f.licence}.txt`);
    for (const l of LOOKS) for (const pair of l.pairs) for (const family of pair) expect(FACE_FAMILIES).toContain(family);
  });

  it("fonts/looks.css is the file the list produces", () => {
    expect(fontsCss).toBe(facesCss({ root: ROOT }));
  });
});

describe("with the rest of the app", () => {
  it("the new templates are the gallery; every old one is legacy and unchanged", () => {
    expect(GALLERY_IDS).toEqual(LOOK_IDS);
    for (const id of LEGACY_IDS) expect(isLegacy(id)).toBe(true);
    for (const id of GALLERY_IDS) expect(isLegacy(id)).toBe(false);
    expect(LEGACY_IDS).toHaveLength(TEMPLATE_IDS.length - LOOKS.length);
    expect(LEGACY_IDS.slice(0, 12)).toEqual(["card", "rail", "columns", "timetable", "label", "steno", "classic", "banner", "ledger", "boxed", "accent", "sidebar"]);
  });

  it("'auto' on a saved resume still means what it meant; new resumes get a new template by audience", () => {
    expect(getTemplate({ mode: "student", theme: { template: "auto" } }).id).toBe("card");
    expect(getTemplate({ mode: "professional", theme: { template: "auto" } }).id).toBe("rail");
    expect(getTemplate({ mode: "developer", theme: { template: "auto" } }).id).toBe("columns");
    expect(["student", "professional", "developer"].map(lookForAudience)).toEqual(["band", "quiet", "margin"]);
    for (const id of ["band", "quiet", "margin"]) expect(GALLERY_IDS).toContain(id);
  });

  it("a new template opens on a resume, with its own colours and first font pairing, and switches back", () => {
    const r = normalizeResume({ mode: "professional", theme: { template: "route" } });
    expect(r.theme.template).toBe("route");
    const look = TEMPLATES.route.look;
    const style = templateStyle("route");
    expect(style).toMatchObject({ primary: look.colours[0][0], secondary: look.colours[0][1], fontFamily: look.pairs[0][1], activeIndex: -1 });
    const there = restyle({ ...r, theme: { ...r.theme, template: "route" } });
    expect(there.theme).toMatchObject({ primary: look.colours[0][0], styledFor: "route" });
    const edited = { ...there, theme: { ...there.theme, primary: "#222222" } };
    const back = restyle({ ...edited, theme: { ...edited.theme, template: "classic" } });
    expect(back.theme.styles.route).toMatchObject({ primary: "#222222" });
    expect(restyle({ ...back, theme: { ...back.theme, template: "route" } }).theme.primary).toBe("#222222");
  });

  it("an old template's colours and fonts are not the new ones', and the default palette is untouched", () => {
    expect(DEFAULT_PALETTE).toHaveLength(9);
    expect(FONT_OPTIONS.map((f) => f.value)).not.toContain("Mona Sans");
  });

  it("defineLook keeps what it is given", () => {
    const l = defineLook({ ...LOOKS[0], id: "again", body: "side-start" });
    expect(l.layout).toBe("two-column");
    expect(l.side).toContain("education");
  });
});
