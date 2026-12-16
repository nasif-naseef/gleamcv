// @vitest-environment node
import { expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { readFiles } from "./readFile.js";
import { BACKUP_FORMAT } from "../resume/library.js";
import { emptyResume } from "../resume/model.js";

it("opens a Shortlist PDF's own data losslessly, and a Shortlist backup", async () => {
  const resume = emptyResume();
  resume.info.name = "Ada Lovelace";
  const text = JSON.stringify({ format: BACKUP_FORMAT, version: 1, name: "Ada", resume });
  const doc = await PDFDocument.create();
  doc.addPage().drawText("Ada");
  await doc.attach(new TextEncoder().encode(text), "shortlist-resume.json", { mimeType: "application/json", afRelationship: "Source" });
  const out = await readFiles([{ name: "ada.pdf", bytes: new Uint8Array(await doc.save()) }]);
  expect(out.kind).toBe("backup");
  expect(out.resume.info.name).toBe("Ada Lovelace");
  const json = await readFiles([{ name: "ada.json", bytes: new TextEncoder().encode(text) }]);
  expect(json).toMatchObject({ kind: "backup", name: "Ada" });
  await expect(readFiles([{ name: "x.json", bytes: new TextEncoder().encode("{}") }])).rejects.toMatchObject({ code: "wrong-type" });
});
