// "What is this resume for?" Asked once, on the Start screen. The answer is the
// resume's mode (resume/modes.js), which sets the order of the sections, the
// hints and the template we suggest. Never shown as a switch afterwards.
export const AUDIENCES = [
  { id: "first", mode: "student", title: "A first job or internship", text: "School and projects come first." },
  { id: "next", mode: "professional", title: "My next job", text: "Experience comes first." },
  { id: "tech", mode: "developer", title: "A job in tech", text: "Projects and skills come first." },
];

export const audienceFor = (mode) => AUDIENCES.find((a) => a.mode === mode) ?? AUDIENCES[1];
