import { describe, expect, it } from "vitest";
import { memoryStorage } from "./safety/storage";
import { startRoute } from "./start";

// One visit, described the way the browser gives it to us.
const visit = ({ url = "https://editor.example/app/", saved = {}, session = {}, handoff } = {}) => {
  const storage = memoryStorage();
  for (const [k, v] of Object.entries(saved)) storage.setItem(k, v);
  const live = memoryStorage();
  for (const [k, v] of Object.entries(session)) live.setItem(k, v);
  return startRoute({ location: new URL(url), storage, session: live, handoff });
};

describe("where a visit begins", () => {
  it("sends a first visit to the root, with nothing saved, to the landing page", () => {
    expect(visit()).toEqual({ to: "landing", url: "https://editor.example/app/welcome/" });
  });

  it("opens the Start screen for ?start, also with nothing saved", () => {
    expect(visit({ url: "https://editor.example/app/?start" })).toEqual({ to: "start" });
  });

  it("opens Connect AI for ?connect (the landing page's guide), with or without saved work", () => {
    expect(visit({ url: "https://editor.example/app/?connect" })).toEqual({ to: "connect" });
    expect(visit({ url: "https://editor.example/app/?connect", saved: { "resume:v2": "{}" } })).toEqual({ to: "connect" });
    expect(visit({ url: "https://editor.example/app/?connect#r=abc" })).toEqual({ to: "write" });
  });

  it("goes straight to writing when anything is saved (the first resume or a list of resumes)", () => {
    expect(visit({ saved: { "resume:v2": "{}" } })).toEqual({ to: "write" });
    expect(visit({ saved: { "resumes:index": '{"active":"main","items":[]}' } })).toEqual({ to: "write" });
    expect(visit({ url: "https://editor.example/app/?start", saved: { "resume:v2": "{}" } })).toEqual({ to: "write" });
  });

  it("treats a resume saved in the oldest format (one key per field) as saved work", () => {
    expect(visit({ saved: { exp: '[{"postname":"Analyst"}]', name: "Maya" } })).toEqual({ to: "write" });
    expect(visit({ saved: { theme_primary: "#34678c" } })).toEqual({ to: "write" });
  });

  it("keeps share links working: they open the shared page, never the landing page", () => {
    expect(visit({ url: "https://editor.example/app/#r=abc" })).toEqual({ to: "write" });
    expect(visit({ url: "https://editor.example/app/#r=" })).toEqual({ to: "write" });
  });

  it("keeps the move from GitHub Pages and the CLI hand-off working", () => {
    expect(visit({ url: "https://editor.example/app/#move=xyz" })).toEqual({ to: "write" });
    expect(visit({ handoff: { id: "h", text: "{}" } })).toEqual({ to: "write" });
  });

  it("keeps a live session going in this tab", () => {
    expect(visit({ session: { "shortlist:live:main": "abc" } })).toEqual({ to: "write" });
  });

  it("shows the Start screen on this computer's own copy, which has no landing page", () => {
    expect(visit({ url: "http://localhost:5173/" })).toEqual({ to: "start" });
    expect(visit({ url: "http://127.0.0.1:4173/" })).toEqual({ to: "start" });
    expect(visit({ url: "file:///tmp/dist/index.html" })).toEqual({ to: "start" });
  });

  it("treats unreadable storage as nothing saved, without throwing", () => {
    const broken = { getItem() { throw new DOMException("no", "SecurityError"); } };
    const session = { length: 0, key: () => null };
    expect(startRoute({ location: new URL("https://editor.example/app/"), storage: broken, session, handoff: undefined })).toMatchObject({ to: "landing" });
  });
});
