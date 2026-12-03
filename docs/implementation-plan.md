# Implementation plan

Date: 2026-12-02. Status: implemented in the same run (see README for commands).

## Inspection findings

| Item                             | Finding                                                                                                                                                                                                                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Target repo                      | Empty directory, no Git history, no instructions files. `git init` was run (no commit).                                                                                                                                                                                        |
| Reference `../../portfolio-2026` | Exists but contains only `node_modules/.vite/deps/_metadata.json` (empty Vite cache). No source, config, or design to reuse. Left untouched.                                                                                                                                   |
| misarigami.com                   | WordPress 6.8 on Hostinger with Yoast. `robots.txt` allows all. Public REST API: 96 posts, 9 pages, 73 categories, 185 tags, 441 media items. Permalinks are root-level (`/<slug>/`).                                                                                          |
| WP pages                         | `portafolio`, `fotografia`, `ebooks`, `fandubs`, `proyecto-resiliencia` have **no content**. `que-hay-aqui` holds the owner's own introductory text. Legal page references a previous domain and the owner's legal name; not migrated.                                         |
| Images                           | Sample shows third-party stock/wallpaper covers (e.g. `wallhere.com` filenames) and press images in news/review posts. Default rights status: **unverified**.                                                                                                                  |
| YouTube                          | Handle `@MISARIGAMI` resolves to `externalId UC5S8yIekHF46FBDHK2f0MgQ` (verified). Public keyless RSS feed returns 15 recent uploads.                                                                                                                                          |
| Social profiles                  | Old contact page lists Instagram, X/Twitter, Twitch, Facebook, Pinterest, LinkedIn, TikTok, Reddit, Telegram, KakaoTalk, Peoople, Messenger, PayPal. Only Instagram + YouTube were supplied by the owner brief; the rest are recorded as _discovered, unconfirmed_ and hidden. |
| Cosplay portfolio, products      | No source data exists. Development fixtures only (flagged, excluded from production).                                                                                                                                                                                          |

## Assumptions

1. The person commissioning this site acts for the owner, so the owner's **own prose** on misarigami.com is authorized for migration. Images are **not** assumed authorized.
2. `es-AR` and `ARS` are configurable defaults (`src/app/config/site.ts`).
3. Hosting target is unknown → static output, portable redirects (HTML redirect pages + `_redirects` + `vercel.json`-free approach), headers documented per host.
4. No contact provider is configured until the owner creates one.

## Risks

- Dated health/news posts (COVID-19 2020, acné, crioterapia, PS5 news) could mislead → imported as `draft: true` with a review reason.
- Third-party images in posts → not published until promoted with rights evidence.
- Build-time network: none required. Migration and YouTube sync are explicit, offline-safe scripts whose outputs are committed.

## Migration strategy

`scripts/migrate/wp-import.ts`: source = WXR export (`--wxr file.xml`) when available, else the public WP REST API (rate-limited, robots-compliant). HTML → sanitize-html allowlist → Turndown → Markdown. Emits posts, `migration/media-manifest.json` (source URL, sha256 once downloaded, rights status), `migration/redirects.json`, `docs/content-migration-report.md`. `scripts/migrate/promote-media.ts` copies a cleared image into `src/assets` and wires the cover.

## Routes

`/`, `/sobre-mi`, `/portfolio`, `/portfolio/[slug]`, `/videos`, `/tienda`, `/tienda/[slug]`, `/tienda/envios`, `/blog`, `/blog/[slug]`, `/blog/categoria/[slug]`, `/blog/etiqueta/[slug]`, `/blog/rss.xml`, `/contacto`, `/contacto/gracias`, `/privacidad`, `/cookies`, `/terminos`, `/404`, plus legacy redirects `/<old-slug>/ → /blog/<slug>/`. English aliases (`/about`, `/shop`, `/contact`, …) redirect to Spanish paths.

## Component boundaries (FSD)

- `app/`: config, env, layouts, global CSS tokens.
- `pages/`: composition only.
- `widgets/`: header, footer, hero, page sections.
- `features/`: collection filter, media consent facade, contact form (+ provider adapters), lightbox, purchase actions.
- `entities/`: article, cosplay project, product, video, social link (model + card UI).
- `shared/`: UI primitives, URL safety, formatting, SEO/JSON-LD, visibility rules.

## Verification commands

`pnpm check` (astro check), `pnpm lint`, `pnpm format:check`, `pnpm test` (Vitest), `pnpm build`, `pnpm test:e2e` (Playwright + axe, fixtures build), `pnpm audit:content`, `pnpm release:check` (fails while placeholders/fixtures remain), `pnpm verify` (all of the above except release check).
