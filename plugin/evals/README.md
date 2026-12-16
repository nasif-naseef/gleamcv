# GleamCV evals

Behaviour tests for the skills, run with `claude plugin eval`. Each case gives Claude a realistic request in an empty folder, with fixture files copied in by its `scaffold.sh` (from `files/`). It then grades the reply and the files it left behind.

| Case | Checks |
|---|---|
| `tailor-keeps-facts` | writes `resume.brightpay.json`, claims nothing the resume lacks (Mixpanel, fraud), leaves the master alone, reports gaps as questions |
| `critique-weak-resume` | ranks findings P0–P3, quotes the duty-only bullet, catches the typo, invents no numbers, edits nothing, leaves no PDF |
| `pdf-fit-one-page` | tries spacing, margins and size before cutting words, and cuts only with the user's OK |
| `cover-letter-no-invented-motives` | asks why this company instead of inventing a reason |
| `import-old-cv` | copies an old CV into `resume.json` word for word, keeps every number, rejoins a broken word, rewrites nothing |
| `build-asks-first` | interviews one question at a time and writes nothing made up |

Run from the repository root (it costs about $1.50 with Sonnet, including the no-plugin baseline):

```sh
claude plugin eval plugin --scaffold --trust-plugin --no-publish \
  --allow-tools Bash Write Edit Agent --model sonnet --judge-model sonnet --runs 2
```

- `--scaffold` lets each case copy its fixtures in. Only the scripts in this folder run.
- Bash runs inside Claude Code's sandbox, which needs `bubblewrap` and `socat` on Linux.
- If your temp folder is under `/tmp` and file writes fail with `EROFS`, set `TMPDIR` to a folder outside `/tmp`, because the sandbox denies writes to `/tmp`.
- The engine (`npx gleamcv`) can't run inside the eval sandbox, which blocks npm. Instead, `mocks/gleamcv/` answers for the MCP tools:
  - `resume_format` and `example_resume` return the engine's real output;
  - the checks (`validate_resume`, `count_pages`, `compare_resumes`, `ats_check`) answer as if they passed. The graders read the files the agent writes, not these answers.
  - Regenerate the mocks with `npm run sync:mocks` after changing the format. CI fails if they're stale.
  The engine has its own tests in `engine/test/`.
- `--no-publish` keeps the report on your machine.
