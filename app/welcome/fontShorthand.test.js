import { describe, expect, it } from "vitest";
import { brokenFontShorthand } from "./fontShorthand";

describe("brokenFontShorthand", () => {
  it("finds the shorthand the minifier writes when it merges font-stretch into it", () => {
    expect(brokenFontShorthand('body{margin:0;font:100% 17px/1.6 Archivo,ui-sans-serif,sans-serif}')).toBe(true);
    expect(brokenFontShorthand("a { font: 100% 17px/1.6 Archivo }")).toBe(true);
    expect(brokenFontShorthand("a{font:62.5% 17px Archivo}")).toBe(true);
  });

  it("leaves other font rules alone", () => {
    expect(brokenFontShorthand("body{font-family:Archivo;font-size:17px;line-height:1.6}")).toBe(false);
    expect(brokenFontShorthand("code{font:.88em ui-monospace,monospace}")).toBe(false);
    expect(brokenFontShorthand("a{font:17px/1.6 Archivo;font-stretch:100%}")).toBe(false);
    expect(brokenFontShorthand("@font-face{font-stretch:62% 125%}")).toBe(false);
  });
});
