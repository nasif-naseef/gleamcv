// What the template pictures show when the person has written nothing yet: the same example the
// writing screens show in grey (write/example.js). It is drawn only, never saved or printed.
import { isResumeEmpty } from "../../resume/model";
import { exampleResume } from "../write/example";

// The resume to draw a picture of: the person's own, or the example dressed in their page options.
export function pictureResume(resume) {
  return isResumeEmpty(resume) ? exampleResume(resume.mode, resume) : resume;
}
