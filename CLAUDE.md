# CLAUDE.md

Astro 7 static site (Spanish UI, English code). pnpm 12 via Corepack, Node ≥ 22.23.4.

## Commands

- `pnpm dev` · `pnpm build` · `pnpm preview`
- `pnpm check` (types) · `pnpm lint` · `pnpm format:check` · `pnpm test` (Vitest)
- `pnpm test:e2e` — Playwright + axe; builds with fixtures itself (`pnpm build:fixtures`). Needs `pnpm exec playwright install chromium` once.
- `pnpm audit:content` (after a build) · `pnpm release:check` (fails until owner inputs exist — expected)
- `pnpm verify` — full gate

## Conventions

- FSD layers: `pages → widgets → features → entities → shared`. Route files compose only. Pure logic goes in `*/model/*.ts` (no `astro:*` imports) and gets a Vitest test.
- Content schemas are factories in `src/entities/*/model/schema.ts`, wired in `src/content.config.ts`.
- Always filter collections with `isVisible()` (drafts/fixtures) and sort explicitly.
- Every external href goes through `shared/lib/url/safe-url.ts`; external links need `target="_blank" rel="noopener noreferrer"` + `sr-only` text.
- No inline `style=` attributes and no `set:html` with untrusted input — the CSP (hash-based meta) would block or the audit fails. New third-party hosts must be added in `shared/lib/security/csp.ts`.
- Colours only via tokens in `src/app/styles/global.css`; check contrast for new pairs.
- UI copy addresses the reader with **tú** (owner's voice), not voseo.
- Never invent URLs (payment, social, contact), prices, bios or claims. Missing data → hidden action / empty state.
- Never publish migrated blog images without `pnpm migrate:promote` (rights must be `owner`/`licensed`).
- Date-only frontmatter values: format with `formatCalendarDate` (UTC), not `formatDate`.
- `astro preview` is single-instance (lock file); use `astro preview stop` if a port is stuck.
