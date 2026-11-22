# Kaushal's — agent instructions

Read docs/PROJECT_BRIEF.md before any task. Follow the file structure in docs/ARCHITECTURE.md once it exists. Use pnpm. Run pnpm lint and pnpm typecheck before finishing.

Design blueprints live in docs/blueprints/ (mobile/, tablet/, desktop/, shared/).
See docs/blueprints/README.md for the page map. They are reference markup only:
read them for exact layout, sizes, spacing and copy, but never import, render or
copy their inline styles. Rebuild with our tokens and components.

## Commits and authorship

- Never add Co-Authored-By trailers, 'Generated with ...' lines, session links, or any mention of an AI tool or model to commit messages, PR titles/descriptions, code comments or files.
- Commit messages use Conventional Commits (feat:, fix:, chore:, docs:, refactor:, test:), one short subject line, optional body. Nothing else.
- Commits are authored by the git user configured on this machine; never change git user.name or user.email.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
