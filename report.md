# Trying https://shortlist-resume-mcp.shortlist-resume.workers.dev/mcp

2026-12-16T11:10:30.731Z

### Connect
- ok: the server answers initialize (Shortlist 0.1.1)
- ok: it tells the chat how to work (instructions)

### Tools, prompts and the format
- ok: tools/list has 9 tools (resume_format, example_resume, validate_resume, match_job_ad, list_templates, deal_styles, apply_style, export_resume, share_link)
- ok: prompts/list has 4 prompts (build_resume, review_resume, tailor_resume, cover_letter)
- ok: the tailor_resume prompt fills in the job ad
- ok: resume_format describes the file
- ok: the format resource reads
- ok: example_resume gives a developer example

### Build and check a realistic resume
- ok: the resume validates with nothing dropped ([])
- ok: validate_resume lists what the app would drop or change (3 listed)
- ok: match_job_ad finds what the ad wants and the resume lacks (Snowflake)
  match: {"terms":[{"term":"Analyst","count":1,"kind":"name","found":true},{"term":"Data","count":1,"kind":"name","found":true},{"term":"Looker","count":1,"kind":"name","found":true},{"term":"Operations","count":1,"kind":"name","found":true},{"term":"Python","count":1,"kind":"name","found":true},{"term":"Retail","count":1,"kind":"name","found":true},{"term":"Snowflake","count":1,"kind":"name","found":false
- ok: export_resume gives plain text with bullets
- ok: export_resume gives JSON Resume

### Style ideas
- ok: deal_styles deals five looks (dealt:railway-ledger, pick:theatre-programme, challenger:spec-sheet, challenger:bus-route, usual:classic)
- ok: every card has a label, a thesis and a risk
- ok: the same seed deals the same hand
- ok: apply_style puts the pick on (theatre-programme)
- ok: the restyled resume still validates ([])
- ok: apply_style takes plain-words changes on a challenger (spec-sheet)
- ok: a bolder re-roll deals five new looks (record-sleeve, job-card, broadsheet, cookbook, classic)
- ok: the re-roll repeats none of the first hand (the usual stays as the baseline)
- ok: by the third deal it asks what is missing (Not there yet? Say what's missing: the colour, the type, the layout or the spacing.)
- ok: words it can't use come back in unknown (["sparkly"])

### Templates
- ok: list_templates lists 108 templates

### Arabic resume
- ok: the Arabic resume validates ([])
- ok: plain-text export keeps the Arabic
- ok: a style idea keeps the page language (ar)

### Open each look from its share link on the live site, print it and read the PDF back (browser: Google Chrome)
- ok: As written (template auto, Letter paper): share link fits in a chat (1850 characters)
- ok: As written (template auto, Letter paper): the site opens it without errors
- ok: As written (template auto, Letter paper): the PDF opens and reads back, 1 page(s) (A shared resume from Daniel Reyes, read-only. Nothing is saved unless you make a copy.)
- ok: As written (template auto, Letter paper): ATS read-back finds no failures (0 warnings)
- ok: Shortlist's pick: Theatre programme (theatre-programme): share link fits in a chat (1873 characters)
- ok: Shortlist's pick: Theatre programme (theatre-programme): the site opens it without errors
- ok: Shortlist's pick: Theatre programme (theatre-programme): the PDF opens and reads back, 1 page(s) (A shared resume from Daniel Reyes, read-only. Nothing is saved unless you make a copy.)
- ok: Shortlist's pick: Theatre programme (theatre-programme): ATS read-back finds no failures (0 warnings)
- ok: Challenger Spec sheet, darker, in a serif: share link fits in a chat (1873 characters)
- ok: Challenger Spec sheet, darker, in a serif: the site opens it without errors
- ok: Challenger Spec sheet, darker, in a serif: the PDF opens and reads back, 1 page(s) (A shared resume from Daniel Reyes, read-only. Nothing is saved unless you make a copy.)
- ok: Challenger Spec sheet, darker, in a serif: ATS read-back finds no failures (0 warnings)
- ok: Bolder re-roll: Record sleeve (record-sleeve): share link fits in a chat (1872 characters)
- ok: Bolder re-roll: Record sleeve (record-sleeve): the site opens it without errors
- ok: Bolder re-roll: Record sleeve (record-sleeve): the PDF opens and reads back, 1 page(s) (A shared resume from Daniel Reyes, read-only. Nothing is saved unless you make a copy.)
- ok: Bolder re-roll: Record sleeve (record-sleeve): ATS read-back finds no failures (0 warnings)
- ok: Two-column template: Sidebar (sidebar): share link fits in a chat (1848 characters)
- ok: Two-column template: Sidebar (sidebar): the site opens it without errors
- ok: Two-column template: Sidebar (sidebar): the PDF opens and reads back, 1 page(s) (A shared resume from Daniel Reyes, read-only. Nothing is saved unless you make a copy.)
- ok: Two-column template: Sidebar (sidebar): ATS read-back finds no failures (0 warnings)
- ok: Arabic (language ar, right to left): share link fits in a chat (1760 characters)
- ok: Arabic (language ar, right to left): the site opens it without errors
- ok: Arabic (language ar, right to left): the PDF opens and reads back, 1 page(s) (A shared resume from ليلى حداد, read-only. Nothing is saved unless you make a copy.)
- ok: Arabic (language ar, right to left): Arabic reads back in reading order (ليلى حداد | مهندسة برمجيات | مهندسة برمجيات بخبرة ست سنوات في تطبيقات الويب والدفع الإلكتروني. أحب تحويل المشكلات | المعقدة إلى حلول بسيطة وقابلة للقياس.)
- ok: Arabic (language ar, right to left): ATS read-back finds no failures (0 warnings)
- ok: Arabic with a style idea: Patent (patent): share link fits in a chat (1765 characters)
- ok: Arabic with a style idea: Patent (patent): the site opens it without errors
- ok: Arabic with a style idea: Patent (patent): the PDF opens and reads back, 1 page(s) (A shared resume from ليلى حداد, read-only. Nothing is saved unless you make a copy.)
- ok: Arabic with a style idea: Patent (patent): Arabic reads back in reading order (ليلى حداد | مهندسة برمجيات | مهندسة برمجيات بخبرة ست سنوات في تطبيقات الويب والدفع الإلكتروني. أحب تحويل المشكلات المعقدة إلى حلول بسيطة وقابلة | للقياس.)
- ok: Arabic with a style idea: Patent (patent): ATS read-back finds no failures (0 warnings)

Everything worked.
