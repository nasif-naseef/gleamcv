import { act, renderHook, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { logKey } from "../resume/changelogStore";
import { MAIN_ID, keyFor } from "../resume/library";
import { emptyResume, normalizeResume } from "../resume/model";
import { useChangeLog } from "./useChangeLog";

beforeEach(() => localStorage.clear());

const resume = (name, skills) => {
  const r = emptyResume();
  r.info.name = name;
  r.skills = skills;
  return normalizeResume(r);
};
// The resume on screen, with its change log. In the editor useResume saves the resume; here the test does.
function useEditor(first) {
  const [current, replaceResume] = useState(first);
  return { resume: current, log: useChangeLog({ resume: current, replaceResume }, MAIN_ID) };
}
const save = (r) => localStorage.setItem(keyFor(MAIN_ID), JSON.stringify(r));
const savedSteps = () => JSON.parse(localStorage.getItem(logKey(MAIN_ID)) ?? "null")?.steps ?? [];

describe("the change log across a reload", () => {
  it("comes back after a reload, and undoes an AI's step and the person's own as before: later edits stay", async () => {
    const a = resume("Ada Byron", ["Go"]);
    save(a);
    const first = renderHook(() => useEditor(a));
    const b = { ...a, info: { ...a.info, name: "Ada Lovelace" } };
    act(() => first.result.current.log.change(b, { who: "ai" }));
    await waitFor(() => expect(first.result.current.log.steps).toHaveLength(1));
    const c = { ...b, skills: ["Go", "SQL"] };
    act(() => first.result.current.log.change(c, { who: "person" }));
    await waitFor(() => expect(savedSteps()).toHaveLength(2));
    save(c);
    first.unmount();

    // The page loads again; the review asks for the log.
    const again = renderHook(() => useEditor(c));
    expect(again.result.current.log.steps).toHaveLength(0);
    act(() => again.result.current.log.load());
    await waitFor(() => expect(again.result.current.log.steps).toHaveLength(2));
    const [ai, mine] = again.result.current.log.steps;
    expect(ai.who).toBe("ai");
    expect(mine.who).toBe("person");
    await act(async () => expect(await again.result.current.log.undo(ai)).toBe(true));
    expect(again.result.current.resume.info.name).toBe("Ada Byron");
    expect(again.result.current.resume.skills).toEqual(["Go", "SQL"]);
    await act(async () => expect(await again.result.current.log.undo(mine)).toBe(true));
    expect(again.result.current.resume.skills).toEqual(["Go"]);
    expect(again.result.current.resume.info.name).toBe("Ada Byron");
    // The undos are steps too, saved after the ones from before the reload.
    await waitFor(() => expect(savedSteps().map((s) => s.id)).toEqual([1, 2, 3, 4]));
  });

  it("brings the saved log back with the first change after a reload, before recording it", async () => {
    const a = resume("Sam", ["SQL"]);
    save(a);
    const first = renderHook(() => useEditor(a));
    const b = { ...a, skills: ["SQL", "Excel"] };
    act(() => first.result.current.log.change(b, { who: "ai" }));
    await waitFor(() => expect(savedSteps()).toHaveLength(1));
    save(b);
    first.unmount();

    const again = renderHook(() => useEditor(b));
    act(() => again.result.current.log.change({ ...b, info: { ...b.info, name: "Sam Lee" } }, { who: "person" }));
    await waitFor(() => expect(again.result.current.log.steps.map((s) => [s.id, s.who])).toEqual([[1, "ai"], [2, "person"]]));
    await waitFor(() => expect(savedSteps().map((s) => s.id)).toEqual([1, 2]));
  });

  it("opens old saved data with no log as an empty log, and saves the first change", async () => {
    const a = resume("Sam", ["SQL"]);
    save(a);
    const { result } = renderHook(() => useEditor(a));
    act(() => result.current.log.change({ ...a, skills: ["SQL", "Excel"] }, { who: "person" }));
    await waitFor(() => expect(savedSteps()).toHaveLength(1));
    expect(result.current.log.steps).toHaveLength(1);
  });

  it("saves no log for a page that is not saved", async () => {
    const a = resume("", []);
    const { result } = renderHook(() => useEditor(a));
    act(() => result.current.log.change({ ...a, skills: ["SQL"] }, { who: "person" }));
    await waitFor(() => expect(result.current.log.steps).toHaveLength(1));
    expect(localStorage.getItem(logKey(MAIN_ID))).toBeNull();
  });
});
