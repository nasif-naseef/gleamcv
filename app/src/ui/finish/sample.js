// What the template pictures show when the person has written nothing yet.
//
// PLUG IN HERE: the writing package's faint example (the grey sample text of Start and the empty
// sections) should replace `exampleFor`. It must return a whole resume, in the shape of
// resume/model.js, that is never saved or printed. Until then the three example files the engine
// ships are used, one for each audience.
import student from "../../../../engine/examples/student.json";
import professional from "../../../../engine/examples/professional.json";
import developer from "../../../../engine/examples/developer.json";
import { isResumeEmpty, normalizeResume } from "../../resume/model";

const EXAMPLES = { student, professional, developer };

export function exampleFor(mode) {
  return normalizeResume((EXAMPLES[mode] ?? EXAMPLES.professional).resume);
}

// The resume to draw a picture of: the person's own, or the example dressed in their page options.
export function pictureResume(resume) {
  if (!isResumeEmpty(resume)) return resume;
  const example = exampleFor(resume.mode);
  return { ...example, mode: resume.mode, theme: { ...example.theme, ...resume.theme } };
}
