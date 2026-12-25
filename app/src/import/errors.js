// A problem with the file itself, in words for the person who picked it: what
// it is, and what to do instead. `code` is for tests and for the screen to pick
// an icon; `title` and `help` are what is shown.
export class ImportError extends Error {
  constructor(code, title, help) {
    super(`${title} ${help}`);
    this.name = "ImportError";
    this.code = code;
    this.title = title;
    this.help = help;
  }
}

const mb = (n) => Math.round(n / (1024 * 1024));

export const problems = {
  tooBig: (limit) =>
    new ImportError("too-big", "That file is too big to read here.", `The limit is ${mb(limit)} MB. A resume is usually under 1 MB. Try saving it again as a PDF, or paste the text into your resume.`),
  wrongType: (name = "") =>
    new ImportError(
      "wrong-type",
      `${name ? `"${name}"` : "That file"} isn't a kind we can read.`,
      "We can read a PDF, a Word file (.docx), a plain text file (.txt), LinkedIn's data export (the zip, or its .csv files) and a GleamCV backup. If you have an older .doc file, open it in Word and save it as .docx."
    ),
  oldWord: () =>
    new ImportError("old-word", "That is an older Word file (.doc).", "Open it in Word or another editor and choose Save as .docx, or save it as a PDF. Then bring it in again."),
  scan: () =>
    new ImportError(
      "scan",
      "This PDF is a picture of a page, so there is no text to read.",
      "It was probably scanned. Open the original file if you still have it, or save the resume as a PDF from Word or Google Docs. Or type it in: it only takes a few minutes."
    ),
  password: () => new ImportError("password", "This PDF has a password.", "Open it in a PDF viewer, then print it or save a copy without the password, and bring that copy in."),
  tooManyPages: (n, limit) =>
    new ImportError("too-many-pages", `This PDF has ${n} pages.`, `A resume rarely has more than ${limit}. If this is the right file, save just the resume pages as a new PDF and try again.`),
  damaged: (what = "file") => new ImportError("damaged", `We couldn't open that ${what}.`, "It may be damaged or only half downloaded. Download it again, or save it again from the program that made it."),
  empty: () =>
    new ImportError("empty", "We found no resume text in that file.", "Check that it is the right file. If it is a LinkedIn export, bring in the whole zip, or Positions.csv and the others together."),
  tooComplex: () =>
    new ImportError("too-complex", "That file is too large or too complicated to read safely.", "Save a simpler copy, for example a PDF made with Print, and try again."),
  slow: () =>
    new ImportError("slow", "Reading that file took too long, so we stopped.", "Save a simpler copy, for example a PDF made with Print, and try again."),
  encrypted: () =>
    new ImportError("password", "That file is locked with a password.", "Remove the password in the program that made it, save a copy, and bring that copy in."),
};

// The biggest backup or applications file that is read. A resume with a photo is under 3 MB, and a file
// is refused by its size before it is read, because reading a file of hundreds of MB freezes the tab.
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export function checkFileSize(file) {
  if (file.size > MAX_FILE_BYTES) throw problems.tooBig(MAX_FILE_BYTES);
}
