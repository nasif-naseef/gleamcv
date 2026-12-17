import { describe, expect, it } from "vitest";
import { emptyResume, normalizeResume } from "./model";
import { STYLE_KEYS, editedStyle, newResume, resetStyle, restyle, templateStyle, withAudience } from "./styles";
import { TEMPLATE_IDS } from "./templates";

const resume = (theme = {}, mode = "professional") => normalizeResume({ info: { name: "Ada" }, mode, theme });

describe("template styles", () => {
  it("gives every template its own complete look", () => {
    for (const id of TEMPLATE_IDS) {
      const style = templateStyle(id);
      expect(Object.keys(style).sort()).toEqual([...STYLE_KEYS].sort());
    }
    expect(templateStyle("classic")).not.toEqual(templateStyle("rail"));
    // The original three keep the look every resume had before templates had styles.
    const base = emptyResume().theme;
    for (const id of ["card", "rail", "columns"]) {
      expect(templateStyle(id)).toMatchObject({ primary: base.primary, secondary: base.secondary, fontFamily: base.fontFamily });
    }
  });

  it("leaves a resume saved before styles printing exactly as it did", () => {
    const old = resume({ template: "classic", primary: "#003049", secondary: "#d62828", fontFamily: "Georgia", size: "small" });
    expect(old.theme).toMatchObject({ template: "classic", styledFor: "classic", primary: "#003049", fontFamily: "Georgia", size: "small" });
    expect(old.theme.styles).toEqual({});
  });

  it("switching templates puts on the new template's look and keeps your edits to the old one", () => {
    const start = resume({ template: "rail" });
    const edited = { ...start, theme: { ...start.theme, fontFamily: "Georgia", spacing: "compact" } };
    const classic = restyle({ ...edited, theme: { ...edited.theme, template: "classic" } });
    expect(classic.theme).toMatchObject({ template: "classic", styledFor: "classic", ...templateStyle("classic") });
    expect(classic.theme.styles).toEqual({ rail: { fontFamily: "Georgia", spacing: "compact" } });
    const back = restyle({ ...classic, theme: { ...classic.theme, template: "rail" } });
    expect(back.theme).toMatchObject({ ...templateStyle("rail"), fontFamily: "Georgia", spacing: "compact" });
    expect(back.theme.styles).toEqual({});
  });

  it("follows the mode when the template is auto", () => {
    const student = restyle({ ...resume({}, "professional"), mode: "student" });
    expect(student.theme.styledFor).toBe("card");
  });

  it("restyles a file whose template was changed by hand, on load", () => {
    const file = resume({ template: "rail", fontFamily: "Georgia" });
    const reloaded = normalizeResume({ ...file, theme: { ...file.theme, template: "label" } });
    expect(reloaded.theme).toMatchObject({ styledFor: "label", fontFamily: templateStyle("label").fontFamily });
    expect(reloaded.theme.styles.rail).toEqual({ fontFamily: "Georgia" });
  });

  it("lists what you changed from the template's look, and resets it", () => {
    const r = resume({ template: "label" });
    expect(editedStyle(r)).toEqual({});
    const edited = { ...r, theme: { ...r.theme, size: "large" } };
    expect(editedStyle(edited)).toEqual({ size: "large" });
    expect(resetStyle(edited).theme).toMatchObject(templateStyle("label"));
  });

  it("in a file, a template change brings its look, unless styledFor names the new template too", () => {
    const made = resume({ template: "rail", styledFor: "rail", margins: "wide" });
    const moved = normalizeResume({ ...made, theme: { ...made.theme, template: "classic" } });
    expect(moved.theme.margins).toBe(templateStyle("classic").margins);
    expect(moved.theme.styles.rail).toEqual({ margins: "wide" });
    const kept = normalizeResume({ ...made, theme: { ...made.theme, template: "classic", styledFor: "classic" } });
    expect(kept.theme.margins).toBe("wide");
  });

  it("drops saved styles for unknown templates and unknown values", () => {
    const r = resume({ template: "rail", styledFor: "rail", styles: { nope: { size: "small" }, classic: { size: "huge", align: "center", x: 1 } } });
    expect(r.theme.styles).toEqual({ classic: { align: "center" } });
  });
});

describe("fontStack", () => {
  it("quotes the family so names with numbers stay valid CSS, and adds a generic family", async () => {
    const { fontStack } = await import("./model");
    expect(fontStack("Source Serif 4 Variable")).toBe('"Source Serif 4 Variable", serif');
    expect(fontStack("IBM Plex Sans")).toBe('"IBM Plex Sans", sans-serif');
    expect(fontStack('Evil"; color: red')).toBe('"Evil; color: red", sans-serif');
  });

  it("falls back to a bundled face with the script's glyphs on right-to-left pages", async () => {
    const { fontStack } = await import("./model");
    expect(fontStack("Georgia", "ar")).toBe('"Georgia", "Tajawal", serif');
    expect(fontStack("Arial", "fa")).toBe('"Arial", "Beiruti", sans-serif');
    expect(fontStack("Arial", "he")).toBe('"Arial", "Noto Sans Hebrew Variable", sans-serif');
    expect(fontStack("Arial", "de")).toBe('"Arial", sans-serif');
  });
});

describe("audience templates", () => {
  it("starts a new resume on its audience's template, with that template's look", () => {
    expect(newResume("a4", "professional").theme).toMatchObject({ template: "quiet", styledFor: "quiet", ...templateStyle("quiet") });
    expect(newResume("a4", "student").theme.template).toBe("band");
    expect(newResume("letter", "developer").theme).toMatchObject({ template: "margin", paper: "letter" });
    expect(newResume("a4").mode).toBe("professional");
  });

  it("leaves a saved resume on auto, which still means what it always did", () => {
    expect(normalizeResume({ mode: "student" }).theme.template).toBe("auto");
    expect(withAudience(normalizeResume({ mode: "student" }), "developer").theme.template).toBe("auto");
  });

  it("moves a resume that is on its audience's own template to the new audience's", () => {
    const moved = withAudience(newResume("a4", "professional"), "student");
    expect(moved).toMatchObject({ mode: "student", theme: { template: "band", styledFor: "band" } });
  });

  it("keeps a template the person chose", () => {
    const chosen = restyle({ ...newResume("a4", "professional"), theme: { ...newResume("a4").theme, template: "masthead" } });
    expect(withAudience(chosen, "student").theme.template).toBe("masthead");
  });
});
