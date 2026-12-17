import { describe, expect, it } from "vitest";
import { scriptLang } from "./scriptLang";

describe("the language a page is marked with", () => {
  it("follows the script of the text", () => {
    expect(scriptLang(["王小明", "产品经理", "负责支付产品的增长"])).toBe("zh-Hans");
    expect(scriptLang(["山田太郎", "プロダクトマネージャー"])).toBe("ja");
    expect(scriptLang(["김민수", "제품 관리자"])).toBe("ko");
    expect(scriptLang(["สมชาย ใจดี", "ผู้จัดการ"])).toBe("th");
    expect(scriptLang(["राहुल शर्मा", "प्रबंधक"])).toBe("hi");
  });
  it("leaves Latin text, and Latin text with one foreign word, alone", () => {
    expect(scriptLang(["Maya Okafor", "Product Manager"])).toBeNull();
    expect(scriptLang(["Worked with the 北京 team on payments for two years"])).toBeNull();
    expect(scriptLang([undefined, ""])).toBeNull();
  });
});
