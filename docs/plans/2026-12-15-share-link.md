# Share by link, with no server (2026-12-15)

Goal: send a resume to someone to read, without a server, an account or an upload. Agents should make the same links.

## Format

`<app url>#r=<kind><base64url>`. `kind` is `1` for deflate-raw (CompressionStream) or `0` for plain UTF-8 JSON (the fallback when a browser or Node lacks CompressionStream). The JSON is a Shortlist backup without `exportedAt`: `{format: "shortlist", version: 1, name, resume}`. The fragment is never sent in HTTP requests, so GitHub Pages never sees the resume. Code: `app/src/resume/share.js` (pure), bundled into `engine/dist/model.js` for the CLI `share` and MCP `share_link`.

## Decisions

- **Photo off by default.** A photo is a JPEG data URL that doesn't compress and is most of the length. A checkbox adds it.
- **8,000 characters is the safe length** (`SHARE_SAFE_LENGTH`). Past it, the dialog shows no link and says why (without the photo, or save a file). Chat apps, mail clients and some browsers' address bars cut or mangle longer URLs; a typical one-page resume without photo compresses to roughly 1,500 to 3,000 characters. The engine returns the link anyway with `safe: false` and a warning (exit code 1 on the CLI), because an agent may want the length.
- **QR code** only up to 2,953 characters (QR version 40, low error correction, byte mode); above that the dialog says to share the link. Library: `qrcode` (MIT), the one new dependency, imported lazily so the editor's main bundle doesn't carry it. PNG (512 px) and SVG downloads.
- **Incoming links are untrusted:** the payload is capped at 200,000 characters before decoding, inflation stops at 1 MB (zip bombs), JSON must be an object, then `normalizeResume` (the same as any import), and links render through `safeHref`. Nothing is written to storage until the reader presses "Make a copy to edit", which goes through `importResume` (always a new resume, never an overwrite) and clears the fragment.
- **A browser without DecompressionStream("deflate-raw")** gets a plain message naming current browsers, not a broken page. Uncompressed `0` links open everywhere.
- **Read-only view** is a separate small component (`SharedView`) chosen in `App` from the hash, so the editor never loads the shared resume's state, and no edit can reach storage by accident.
- The link's base is the current page (in the app) or the public site (engine), so links made from `shortlist-resume open` on localhost point to localhost; agents should use the engine's link, which points to the public site.
