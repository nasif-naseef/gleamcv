// What a QR code leaves out because both sides know it: a blank resume, and words that are common in resumes.
//
// FROZEN. Printed codes are read with exactly these two values, so never edit them, not even when the model's own
// defaults change. To improve them, add a new kind next to "2" in share.js and keep reading this one.

export const QR_BASE = {
  mode: "professional",
  info: { photourl: "", name: "", subtitle: "", userdesc: "", email: "", contact: "", address: "", github: "", linkedin: "", portfolio: "" },
  skills: [],
  achievements: [],
  interests: [],
  theme: {
    template: "auto",
    size: "medium",
    spacing: "normal",
    margins: "normal",
    align: "left",
    photo: "auto",
    language: "en",
    paper: "a4",
    primary: "#34678c",
    secondary: "rgb(242, 100, 100)",
    fontFamily: "Instrument Sans Variable",
    activeIndex: 0,
    palette: [["#34678c", "rgb(242, 100, 100)"], ["#2b273f", "#2f9e44"], ["#1f1d1a", "#8a7d12"], ["#00797a", "#d9730d"], ["#4658b2", "#4a8bb0"], ["#264653", "#2a9d8f"], ["#8f4f16", "#b9772d"], ["#003049", "#d62828"], ["#8c2f39", "#b23a48"]],
    styledFor: "",
    styles: {},
  },
  sections: { order: null, hidden: [], added: [], newPage: [] },
  custom: [],
  letter: { date: "", recipient: "", company: "", address: "", greeting: "", body: "", closing: "" },
  experience: [{ postname: "", company: "", from: "", to: "", expdesc: "" }],
  education: [{ school: "", course: "", from: "", to: "", ach: "" }],
  projects: [{ name: "", link: "", tech: "", desc: "" }],
  certificates: [{ name: "", link: "", certified: "", desc: "" }],
  languages: [{ name: "", level: "" }],
  volunteering: [{ role: "", org: "", from: "", to: "", desc: "" }],
  references: [{ name: "", relation: "", email: "", phone: "" }],
};

// The compressor points back into this text instead of spelling these out. The likeliest pieces come last, where pointing is cheapest.
export const QR_WORDS =
  `scholarship, award, first-class honours, volunteer, mentoring, presentation, communication, leadership, teamwork, problem solving, time management, Microsoft Office, Excel, PowerPoint, Figma, Photoshop, JavaScript, TypeScript, React, Node.js, Python, Java, C++, SQL, PostgreSQL, HTML, CSS, Docker, Kubernetes, AWS, Azure, Git, Linux, machine learning, data analysis, Agile, Scrum, Roadmapping, Stakeholder management, Project management, Customer service, English, Arabic, French, German, Spanish, Hindi, Native, Fluent, Intermediate, Basic, Certified, Certificate, High School, College, Bachelor of Science in Computer Science, Bachelor of Arts, Master of Business Administration, BSc , MSc , PhD , Economics, Engineering, Software Engineer, Product Manager, Business Analyst, Data Scientist, Designer, Developer, Consultant, Assistant, Coordinator, Director, Intern, Teacher, Nurse, Accountant, Sales, Marketing, Operations, Finance, London, UK, New York, USA, Dubai, UAE, Berlin, Germany, India, Canada, ` +
  `Designed and implemented, Developed, Delivered, Managed a team of , Launched, Improved, Increased revenue by , Reduced costs by , Cut , Grew , Automated, Supported customers, Coordinated, Trained new , Analysed, Organised, Responsible for , Worked with , cross-functional teams, across the , and the , for the , of the , in the , with a , from , to , by **%** by , years of experience in , engineers, designers, customers, business, product, project, reporting, system, process, service, quality, support, performance, every week, a month, a quarter, a year, per cent, million, 000 users. ` +
  `"theme":{"template":"","size":"small","size":"large","spacing":"compact","spacing":"relaxed","margins":"narrow","margins":"wide","paper":"letter","primary":"#","secondary":"#","fontFamily":" Variable","activeIndex":1,"styledFor":"classic"},"sections":{"order":["summary","experience","projects","education","skills","certificates","languages","achievements","interests","volunteering","references"],"hidden":["],"added":["]},"custom":[{"id":"custom-","title":"","entries":[{"title":"","subtitle":"","desc":"` +
  `"}],"volunteering":[{"role":"Volunteer","org":"","from":"","to":"","desc":""}],"references":[{"name":"","relation":"","email":"","phone":""}],"languages":[{"name":"English","level":"Fluent"},{"name":"","level":"Native"}],"certificates":[{"name":"Certified ","link":"https://www.","certified":"","desc":"20"}],"projects":[{"name":"","link":"https://github.com/","tech":"","desc":""}],"education":[{"school":"University of ","course":"BSc ","from":"2014","to":"2018","ach":""},` +
  `"experience":[{"postname":"Senior ","company":"","from":"Jan 2019","to":"Feb 2020","expdesc":"Built "},{"from":"Mar 2021","to":"Apr 2022","from":"May 2023","to":"Jun 2024","from":"Jul 2025","to":"Aug 2026","from":"Sep 2018","to":"Oct 2017","from":"Nov 2016","to":"Dec 2015","to":"Present","expdesc":"Led the ` +
  `[{"mode":"developer","mode":"student","info":{"name":"","subtitle":"","userdesc":"","email":"@gmail.com","contact":"+44 ","address":"","github":"github.com/","linkedin":"linkedin.com/in/","portfolio":"https://"},"skills":["","achievements":["`;
