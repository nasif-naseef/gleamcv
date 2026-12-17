// What a file may cost before we stop reading it. A real resume is far under
// every number; a hostile or mistaken file is not. Each cap has a plain
// message in errors.js, so a person is told what happened and what to do.
export const LIMITS = {
  fileBytes: 20 * 1024 * 1024, // the file as picked
  pages: 12, // a resume is rarely more than three
  itemsPerPage: 20000, // pieces of text pdf.js reports for one page
  chars: 400000, // characters of text in all
  lines: 4000, // lines in all
  entries: 100, // per section (the same number the page keeps, see resume/model.js)
  zipEntries: 400, // files inside a zip or a Word file
  zipBytes: 24 * 1024 * 1024, // all files of a zip, once unpacked
  zipEntryBytes: 12 * 1024 * 1024, // one file of a zip, once unpacked
  xmlBytes: 8 * 1024 * 1024, // the XML of a Word file
  csvRows: 5000, // rows of one LinkedIn file
  csvCell: 20000, // characters of one cell
  readMs: 20000, // time to open and read a file
  parseMs: 4000, // time to understand the lines
};
