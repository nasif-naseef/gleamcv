// Field definitions for the entry-list editors. `row` puts fields side by side.
export const ENTRY_EDITORS = {
  experience: {
    title: "Experience",
    hint: "Roles you've held, most recent first.",
    noun: "experience",
    titleKey: "postname",
    fields: [
      { key: "postname", label: "Job title", placeholder: "Senior Product Designer" },
      { key: "company", label: "Company", placeholder: "Acme Inc." },
      { row: [
        { key: "from", label: "From", placeholder: "Jan 2021" },
        { key: "to", label: "To", placeholder: "Mar 2024", present: true },
      ] },
      { key: "expdesc", label: "What you did", placeholder: "Led the redesign of…\nCut onboarding time by 30%…", multiline: true, help: "Each line becomes a bullet point." },
    ],
    // Earlier roles at the same company (a promotion). The fields above are the latest role.
    roleFields: [
      { key: "postname", label: "Job title", placeholder: "Product Designer" },
      { row: [
        { key: "from", label: "From", placeholder: "Jun 2018" },
        { key: "to", label: "To", placeholder: "Jan 2021" },
      ] },
      { key: "expdesc", label: "What you did", placeholder: "Designed…", multiline: true, help: "Each line becomes a bullet point." },
    ],
  },
  education: {
    title: "Education",
    hint: "Degrees, courses and schools.",
    noun: "education",
    titleKey: "school",
    fields: [
      { key: "school", label: "School", placeholder: "State University" },
      { key: "course", label: "Course", placeholder: "BSc Computer Science" },
      { row: [
        { key: "from", label: "From", placeholder: "Sep 2016" },
        { key: "to", label: "To", placeholder: "Jun 2020", present: true },
      ] },
      { key: "ach", label: "Highlights", placeholder: "First-class honours\nThesis on…", multiline: true, help: "Each line becomes a bullet point." },
    ],
  },
  projects: {
    title: "Projects",
    hint: "Things you've built. Add a link so people can see them.",
    noun: "project",
    titleKey: "name",
    fields: [
      { key: "name", label: "Name", placeholder: "Resume Builder" },
      { key: "link", label: "Link", placeholder: "https://github.com/you/project", type: "url" },
      { key: "tech", label: "Tech used", placeholder: "React, Vite, Node" },
      { key: "desc", label: "Description", placeholder: "What it does and why it matters.", multiline: true },
    ],
  },
  certificates: {
    title: "Certificates",
    hint: "Certifications and licences.",
    noun: "certificate",
    titleKey: "name",
    fields: [
      { key: "name", label: "Name", placeholder: "AWS Certified Developer" },
      { key: "link", label: "Link", placeholder: "https://verify.example.com/…", type: "url" },
      { key: "certified", label: "Certified by", placeholder: "Amazon Web Services" },
      { key: "desc", label: "Description", placeholder: "Associate level, 2024.", multiline: true },
    ],
  },
  languages: {
    title: "Languages",
    hint: "Languages you speak, and how well.",
    noun: "language",
    titleKey: "name",
    fields: [
      { row: [
        { key: "name", label: "Language", placeholder: "Spanish" },
        { key: "level", label: "Level", placeholder: "Fluent", options: ["Native", "Fluent", "Professional", "Conversational", "Basic"] },
      ] },
    ],
  },
  volunteering: {
    title: "Volunteering",
    hint: "Unpaid roles, causes and community work.",
    noun: "volunteer role",
    titleKey: "role",
    fields: [
      { key: "role", label: "Role", placeholder: "Mentor" },
      { key: "org", label: "Organisation", placeholder: "Code Club" },
      { row: [
        { key: "from", label: "From", placeholder: "Jan 2022" },
        { key: "to", label: "To", placeholder: "Dec 2023", present: true },
      ] },
      { key: "desc", label: "What you did", placeholder: "Ran weekly coding sessions for 20 kids…", multiline: true, help: "Each line becomes a bullet point." },
    ],
  },
  references: {
    title: "References",
    hint: "People who can vouch for you. Ask them first.",
    noun: "reference",
    titleKey: "name",
    fields: [
      { key: "name", label: "Name", placeholder: "Alex Morgan" },
      { key: "relation", label: "Role and company", placeholder: "Engineering Manager, Acme Inc." },
      { row: [
        { key: "email", label: "Email", placeholder: "alex@example.com", type: "email" },
        { key: "phone", label: "Phone", placeholder: "+1 555 0100", type: "tel" },
      ] },
    ],
  },
};

// Entries of a section the user names themselves: publications, talks, courses…
export const CUSTOM_EDITOR = {
  title: "Custom section",
  hint: "Anything that doesn't fit elsewhere: publications, talks, courses, patents.",
  noun: "entry",
  titleKey: "title",
  fields: [
    { key: "title", label: "Title", placeholder: "Designing calm interfaces" },
    { key: "subtitle", label: "Subtitle", placeholder: "Talk at FrontendConf" },
    { row: [
      { key: "from", label: "From", placeholder: "2024" },
      { key: "to", label: "To", placeholder: "", present: true },
    ] },
    { key: "desc", label: "Details", placeholder: "One line per point.", multiline: true, help: "Each line becomes a bullet point." },
  ],
};
