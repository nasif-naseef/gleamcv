import { describe, expect, it } from "vitest";
import { calendarFile, fold, icsText, jobEvents } from "./ics";

const job = {
  id: "j1",
  company: "Ledger, Inc.",
  role: "Senior PM",
  link: "https://example.com/ad",
  notes: "Ask about; team",
  followUp: "2026-12-30",
  interviews: [
    { id: "i1", when: "2026-12-18T10:30", kind: "video", notes: "Bring\nportfolio" },
    { id: "i2", when: "2026-12-20", kind: "phone", notes: "" },
    { id: "i3", when: "", kind: "other", notes: "" },
  ],
};

describe("calendar file", () => {
  it("escapes text values", () => expect(icsText("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne"));
  it("folds long lines at 75 octets without cutting a character", () => {
    const folded = fold("X:" + "山".repeat(60));
    for (const part of folded.split("\r\n")) expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75);
    expect(folded.replace(/\r\n /g, "")).toBe("X:" + "山".repeat(60));
  });
  it("makes an event for each dated interview and the follow-up", () => {
    expect(jobEvents(job).map((e) => e.uid)).toEqual(["j1-i1@shortlist", "j1-i2@shortlist", "j1-follow-up@shortlist"]);
  });
  it("writes floating times and all-day dates", () => {
    const { text, count } = calendarFile([job], { now: new Date("2026-12-16T12:00:00Z") });
    expect(count).toBe(3);
    expect(text).toContain("DTSTART:20261218T103000\r\n");
    expect(text).toContain("DTEND:20261218T113000\r\n");
    expect(text).toContain("DTSTART;VALUE=DATE:20261220\r\n");
    expect(text).toContain("DTEND;VALUE=DATE:20261231\r\n");
    expect(text).toContain("DTSTAMP:20261216T120000Z");
    expect(text).toContain("SUMMARY:Interview (video): Senior PM at Ledger\\, Inc.");
    expect(text).toContain("DESCRIPTION:Bring\\nportfolio\\nJob ad: https://example.com/ad");
    expect(text.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(text.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
  it("has no events for an application without dates", () => {
    expect(calendarFile([{ ...job, followUp: "", interviews: [] }]).count).toBe(0);
  });
});
