#!/usr/bin/env python3
"""Build a Shortlist share link for a resume file. Standard library only.

The link opens the resume read-only on the Shortlist site, with Print and
"Make a copy to edit". The resume travels in the link's # part, which browsers
never send to a server, so nothing is uploaded anywhere.

Usage:
  python3 share_link.py resume.json            # prints the link
  python3 share_link.py resume.json --json     # {url, length, safe, compressed, warning?}
  python3 share_link.py - < resume.json        # read from stdin
Options: --name "label"  --photo (keep the photo; off by default)  --plain (no compression)
         --base URL (another copy of the site)

Same encoding as the app (app/src/resume/share.js):
  "#r=" + "1" + base64url(deflate-raw(UTF-8 JSON))   (default)
  "#r=" + "0" + base64url(UTF-8 JSON)                (--plain)
The JSON is {"format": "shortlist", "version": 1, "name": ..., "resume": ...}.
"""

import argparse
import base64
import json
import sys
import zlib

BASE = "https://nasif-naseef.github.io/shortlist-resume/"
SAFE_LENGTH = 8000  # longer links get cut by some chat apps, mail clients and QR codes
KNOWN_KEYS = {
    "mode", "info", "experience", "education", "projects", "certificates", "languages", "volunteering",
    "references", "skills", "achievements", "interests", "custom", "sections", "letter", "theme",
}


class ShareError(Exception):
    pass


def load(text):
    try:
        data = json.loads(text.lstrip("﻿"))
    except json.JSONDecodeError as error:
        raise ShareError(f"The file isn't valid JSON: {error}") from None
    if not isinstance(data, dict):
        raise ShareError("The file doesn't hold a resume: expected a JSON object.")
    if data.get("format") in ("shortlist", "custom-resume-generator"):
        resume, name = data.get("resume"), data.get("name", "")
    else:
        resume, name = data, ""
    if not isinstance(resume, dict):
        raise ShareError("The file doesn't hold a resume: its \"resume\" is not an object.")
    return resume, name if isinstance(name, str) else ""


def warnings_for(resume):
    notes = []
    unknown = sorted(set(resume) - KNOWN_KEYS)
    if unknown:
        notes.append("These fields aren't part of the Shortlist format and will be dropped: " + ", ".join(unknown))
    info = resume.get("info")
    if not isinstance(info, dict) or not str(info.get("name", "")).strip():
        notes.append("The resume has no name in info.name.")
    return notes


def encode(resume, name="", photo=False, compress=True):
    resume = dict(resume)
    if not photo and isinstance(resume.get("info"), dict):
        resume["info"] = {**resume["info"], "photourl": ""}
    payload = {"format": "shortlist", "version": 1, "name": name, "resume": resume}
    # Compact and not ASCII-escaped, exactly as JavaScript's JSON.stringify writes it.
    try:
        raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    except UnicodeEncodeError:
        raise ShareError("The resume has a broken character (an unpaired surrogate); retype that text.") from None
    if compress:
        packer = zlib.compressobj(9, zlib.DEFLATED, -15)  # raw deflate: no zlib header, like deflate-raw
        raw = packer.compress(raw) + packer.flush()
    text = base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")
    return ("1" if compress else "0") + text


def link(payload, base=BASE):
    return f"{base.split('#')[0]}#r={payload}"


def main(argv=None):
    parser = argparse.ArgumentParser(description="Make a Shortlist share link for a resume file.")
    parser.add_argument("file", help="resume file (Shortlist backup or bare resume object), or - for stdin")
    parser.add_argument("--name", help="label for the resume (default: the file's own name field)")
    parser.add_argument("--photo", action="store_true", help="keep the photo (makes the link much longer)")
    parser.add_argument("--plain", action="store_true", help="don't compress (longer link)")
    parser.add_argument("--base", default=BASE, help="the site's address")
    parser.add_argument("--json", action="store_true", help="print a JSON report instead of the bare link")
    args = parser.parse_args(argv)
    try:
        if args.file == "-":
            text = sys.stdin.read()
        else:
            with open(args.file, encoding="utf-8") as handle:
                text = handle.read()
        resume, name = load(text)
        url = link(encode(resume, args.name if args.name is not None else name, args.photo, not args.plain), args.base)
    except (OSError, ShareError) as error:
        print(f"share_link: {error}", file=sys.stderr)
        return 2
    notes = warnings_for(resume)
    safe = len(url) <= SAFE_LENGTH
    warning = None
    if not safe:
        warning = (
            f"The link is {len(url):,} characters, over the {SAFE_LENGTH:,} that chat apps and mail reliably keep. "
            + ("Try it without the photo." if args.photo else "Give the resume file instead (the site's Open file).")
        )
        notes.append(warning)
    if args.json:
        report = {"url": url, "length": len(url), "safe": safe, "compressed": not args.plain}
        if warning:
            report["warning"] = warning
        if len(notes) > (1 if warning else 0):
            report["notes"] = [n for n in notes if n != warning]
        print(json.dumps(report, ensure_ascii=False))
    else:
        print(url)
        for note in notes:
            print(f"share_link: {note}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
