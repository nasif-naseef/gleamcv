# Ask your AI through the connection, and whether MCP needs sign-in

Date: 2026-12-17. The owner asked for "Ask your AI about this" to work through the MCP connection, and whether the MCP server needs authentication.

## Decisions

1. **No sign-in.** GleamCV has no accounts, so there is no one to sign in as. OAuth would mean building accounts, keeping them, and holding tokens, which is more personal data than the thing it protects. The MCP specification (2026-07-28) says authorization is optional; Claude supports servers with none ("No sign-in"), and ChatGPT accepts "No authentication".
2. **A session code is the key to an open resume.** 100 random bits, made when the person presses Start, dead when they press Stop, 30 minutes after the page closes, or after 12 hours. It opens one resume and nothing else. The person sees every change and keeps or undoes it. This is the same strength of protection a share link has, for a much shorter time.
3. **One address for everyone; the code goes in the message.** Until now each session had an address of its own, so a person had to add a new connector each time. Now `/mcp` is added once and `get_resume` and `update_resume` take the code. The old form (`/mcp/s/<code>`) still works.
4. **The page tells the session what is being asked.** A server cannot push a question into a chat. So the button does two things: it copies a short message to paste, and it leaves the request in the session, where `get_resume` returns it as `asking`. An AI that is already connected then knows what "help me with this" means. The next edit clears it.
5. **"Connected" means an AI came.** The session tells the page about each read and edit. Until the first one the page says it is waiting.
6. **Without a connection there is a choice**, not only a copied prompt. Connecting takes the question along.

## What we accept

- The code is pasted into a chat, so the AI's provider sees it, as it sees the resume. It stops working when the session ends.
- OpenAI's guide advises signing people in before tools that write. Our write tool changes only a copy the person has open, and only with their code. If a directory reviewer asks for more, the next step is OAuth whose consent screen is the open GleamCV page (press Allow there), still with no account.

## Also decided in this round

- Start is on the section bar; Jobs is on the top bar. Both could be reached only from one place before.
- Side-by-side fields are kept for short values (dates, phone and place). Names and titles get a full row.
- Headings that take focus when a screen opens show no ring: they are not controls.
- The QR code spells the resume shorter than the copied link: only what differs from a blank resume, compressed against a word list, written as digits (`#q=`, payload kind `2`). An ordinary resume went from 125 to 89 squares a side, a nearly empty one from 93 to 45. The word list and the blank resume in `app/src/resume/qrBase.js` are frozen, because printed codes are read with them; a test fails if they change. The copied link stays `#r=` with kind `1`, so older copies of the app and the engine can read it.
- Considered and not done: keeping the resume on a server behind a short address. The code would be tiny, but the resume would have to be uploaded, which the privacy promise rules out.
- The brand is in the colours, the mark in the middle, the soft shapes and the card. Rounding is limited by what OpenCV's reader accepts: corner squares by 0.6 of a square, the rest by 0.5, or 0.3 past 100 squares a side. Checked with ZXing (all sizes, also blurred, tilted, noisy and small) and OpenCV (reads the branded code where it reads a plain one; on some picture sizes it reads neither).

Sources: [MCP authorization](https://modelcontextprotocol.io/specification/latest/basic/authorization), [Claude connector authentication](https://claude.com/docs/connectors/building/authentication), [OpenAI Apps SDK authentication](https://developers.openai.com/apps-sdk/build/auth), read 17 December 2026.
