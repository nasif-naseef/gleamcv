---
name: track-applications
description: Keeps a simple job-application tracker in applications.json (company, role, status, date, link, resume sent, notes, follow-up date, interviews, contacts), the same fields as the Shortlist editor's Applications view. Use when the user applies somewhere, gets a reply, books an interview, meets a recruiter, asks what they've applied to, or wants follow-up reminders.
---

<!-- Generated from plugin/skills by scripts/sync-skills.js. Edit the source, then run npm run sync:skills. -->

# Track applications

## The file

`applications.json` in the working folder:

```json
{
  "format": "shortlist-applications",
  "version": 1,
  "applications": [
    {
      "id": "k3j9x2ab",
      "status": "applied",
      "company": "Acme Corp",
      "role": "Senior Product Manager",
      "date": "2026-12-06",
      "link": "https://jobs.example.com/123",
      "resume": "resume.acme-corp.json",
      "notes": "Referred by Sam.",
      "followUp": "2026-12-13",
      "interviews": [
        { "id": "i7x2k9qa", "when": "2026-12-18T14:30", "kind": "video", "notes": "Hiring manager" }
      ],
      "contacts": [
        { "id": "c4m8p1zd", "name": "Sam Lee", "role": "Recruiter", "contact": "sam@example.com" }
      ]
    }
  ]
}
```

- `status` is one of: `wishlist`, `applied`, `interview`, `offer`, `rejected`.
- `id`: 8 random lowercase letters and digits, unique in the file.
- `date`: the date of the last status change, as YYYY-MM-DD.
- `resume`: the file that was sent, so it can be found again for the interview.
- `ad` (optional): the job ad's text. The editor's Applications view reads it to show which of the ad's words the resume has and lacks. Leave it out if the ad is saved as a file under `career/ads/`; add it only when the user wants the match in the editor.
- `followUp` (optional): the date to follow up, YYYY-MM-DD, or `""`. It is due on or after that day while the status is `wishlist`, `applied` or `interview`; the editor marks it "Follow up due".
- `interviews` (optional): a list of `{id, when, kind, notes}`. `when` is local time `YYYY-MM-DDTHH:MM` (or just `YYYY-MM-DD`); `kind` is `phone`, `video`, `onsite` or `other`.
- `contacts` (optional): a list of `{id, name, role, contact}`; `contact` is an email or a link.
- Ids inside the lists are 8 random lowercase letters and digits, unique in that list. Fields the editor doesn't know are dropped when it opens the file; older files without these fields load as they are.
- Every other value is a string; use `""` when unknown. Newest first.
- The Shortlist editor opens this file (Applications, then "Open file") and adds the applications it doesn't have yet; its "Save file" writes the same format. If the user tracks in the editor too, ask for the saved file and merge by `id` before changing anything.

## With the MCP tools

When the Shortlist MCP tools are available, use them instead of editing the file: `track_application` adds or updates (it finds the same company and role, dates status changes and keeps earlier notes; `followUp` sets the follow-up date, and `interview` and `contact` each add one to the lists), `list_applications` lists (`due: true` for follow-ups that have come), and `workspace_status` shows counts, follow-ups due and resume files that don't exist. They write the same file.

## Steps

- **Add:** after tailoring or when the user says they applied, add an entry, asking only for what you don't know. Don't add duplicates: if the same company and role exist, update that one.
- **Update:** change `status` and `date`, and add to `notes` (keep earlier notes; put the newest first with its date).
- **Follow-ups:** when the user says they'll chase or hear back by a date, set `followUp`. After a follow-up is done, set the next one or clear it.
- **Interviews and contacts:** when an interview is booked, add it (ask for the time and type if you don't know them) and move the status to `interview`. Add recruiters and interviewers as contacts, only with details the user gave.
- **Review:** when asked "where am I?", show a short table grouped by status, then the follow-ups that are due (a `followUp` on or before today, or no change for 10+ days when none is set) and the upcoming interviews.
- **Interview prep:** when one moves to `interview`, offer to go through the resume that was sent (`resume`) and the saved ad (`career/ads/`) to prepare likely questions.

Read the file, change it, and write it back whole; check it still parses as JSON afterwards.
