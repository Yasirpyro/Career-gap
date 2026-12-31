Read `.agents/codex.md` before work. Follow its role scopes, sprint order, checks, and reporting rules.
Read [[PRD (3)]]` for product requirements. Track sprint state in `progress.md`.

Use Yasirpyro <yasirpiro1@gmail.com> for commit authorship and committer identity.
Before any push, verify the authenticated GitHub login is Yasirpyro for the actual push transport.
Stop the push if the login differs or cannot be verified.
Defer Cloudflare Workers deployment until the complete product works end to end on localhost.

Use low reasoning effort for routine delegated work. Pass the task, relevant paths, and acceptance checks in a short brief.
Reuse the same worker for follow-ups. Share findings and failing checks instead of full command output.
Run focused checks during edits. Run the required final checks once per report.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
