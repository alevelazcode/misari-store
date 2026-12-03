# Misari Gami — website

Static Astro site for Misari Gami (cosplayer, creator, writer, YouTuber and seller): cosplay portfolio,
videos, a migrated 80-post blog, a shop catalog with external payment links, and a contact form.
No server, database, paid API or paid SaaS is required.

## Prerequisites

- Node.js **≥ 22.23.4** (Astro 7.4 requirement; developed on Node 24.16) — see `.nvmrc`
- pnpm **12.25.1** via Corepack: `corepack enable` (the version is pinned in `package.json#packageManager`)

## Commands

| Command                                                 | What it does                                                                                                                        |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install --frozen-lockfile`                        | Install exactly what `pnpm-lock.yaml` records                                                                                       |
| `pnpm dev`                                              | Dev server on http://localhost:4321 (CSP is not applied in dev)                                                                     |
| `pnpm build`                                            | Static build into `dist/`                                                                                                           |
| `pnpm preview`                                          | Serve `dist/` (foreground; `--background` / `astro preview stop` also available)                                                    |
| `pnpm check`                                            | `astro check` (strict TypeScript + Astro diagnostics)                                                                               |
| `pnpm lint` / `pnpm format:check`                       | ESLint (typescript-eslint strict + astro) / Prettier                                                                                |
| `pnpm test`                                             | Vitest unit tests (schemas, URL safety, commerce, providers, migration transform)                                                   |
| `pnpm test:e2e`                                         | Playwright e2e + axe (desktop + mobile) against a fixtures build; first run `pnpm exec playwright install chromium`                 |
| `pnpm screenshots`                                      | Full-page screenshots at 360/768/1440 px into `screenshots/`                                                                        |
| `pnpm audit:content`                                    | Broken internal links/assets, unsafe links, raw HTML, duplicate slugs (run after a build)                                           |
| `pnpm release:check`                                    | Audit **plus** the release gate: fails while fixtures, unreviewed legal text, missing contact channel or unreviewed alt text remain |
| `pnpm verify`                                           | check → lint → format → unit → build → audit → e2e                                                                                  |
| `pnpm migrate:wp [--wxr export.xml] [--download-media]` | Re-run the WordPress migration (see `docs/content-migration.md`)                                                                    |
| `pnpm migrate:promote <slug> --rights owner --alt "…"`  | Publish a cached, rights-cleared blog cover                                                                                         |
| `pnpm sync:youtube`                                     | Refresh `src/content/videos/youtube.json` + local posters from the public RSS feed (no key)                                         |
| `pnpm sync:instagram`                                   | Verify curated Instagram posts via official oEmbed (author must be the owner)                                                       |

A production deploy should run: `DEPLOY_ENV=production pnpm build && pnpm release:check`.

## Environment variables

Copy `.env.example` to `.env`. All values are optional and safe to expose (no secrets exist in this project).

| Variable                   | Purpose                                                                                                               |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL`                 | Canonical origin (default `https://misarigami.com`)                                                                   |
| `DEPLOY_ENV`               | `development` \| `preview` \| `production`. Only `production` emits `index` robots meta and an allow-all `robots.txt` |
| `PUBLIC_CONTACT_PROVIDER`  | `none` \| `formspree` \| `netlify`                                                                                    |
| `PUBLIC_FORMSPREE_FORM_ID` | Formspree form ID (public by design; appears in the form `action`)                                                    |
| `PUBLIC_CONTACT_EMAIL`     | Owner-verified fallback email shown when the form is unavailable                                                      |
| `SHOW_FIXTURES`            | Render development fixtures. The build **refuses** `SHOW_FIXTURES=true` with `DEPLOY_ENV=production`                  |

## The shop (main focus)

The home page and navigation are shop-first. Products are grouped by **how they can be bought**:

| `availability` | Route                     | Meaning                                                       | Primary button              |
| -------------- | ------------------------- | ------------------------------------------------------------- | --------------------------- |
| `disponible`   | `/tienda/disponible/`     | in stock                                                      | "Comprar con Mercado Pago"  |
| `preventa`     | `/tienda/preventa/`       | reserve before it arrives (`leadTime`, e.g. "llega en marzo") | "Reservar con Mercado Pago" |
| `por-encargo`  | `/tienda/por-encargo/`    | ordered/made after purchase (`leadTime`, e.g. "20 a 30 días") | "Encargar con Mercado Pago" |
| `agotado`      | listed last in `/tienda/` | sold out — never shows a payment link                         | "Consultar reposición"      |

Category (`pokemon`, `maquillaje`, `cosplay`, `pelucas`, `prints`) is a secondary chip filter.

### Loading products from a spreadsheet (easiest)

1. Copy `docs/productos-plantilla.csv` into Google Sheets/Excel, one row per product.
   Columns: `titulo`, `categoria`, `disponibilidad` (disponible / preventa / por encargo / agotado), `precio`
   (e.g. `25.000`), `precio_desde` (si/no), `tiempo_estimado`, `resumen`, `descripcion`, `mercado_pago`,
   `mercado_libre`, `consultar` (si/no), `imagen` (path to the owner's photo), `alt_imagen`, `destacado`, `etiqueta`.
2. Export as CSV and run `pnpm products:import productos.csv --dry-run` (validates), then without `--dry-run`.
3. Delete the `fixture-*.md` sample products, `pnpm dev`, check `/tienda/`.

The importer rejects unknown categories/states, invalid prices, missing alt text, non–Mercado Pago/Libre
links and reserved slugs, with row numbers. Prices record today's date as "precio confirmado el…".

## Authoring content

All content is local and validated by Zod schemas in `src/content.config.ts` (build fails on invalid data).

- **Products** – `src/content/products/<slug>.md` (or via CSV above): `category`, `availability`, optional
  `leadTime`, `badge` (must be true, e.g. "Nuevo"), `price {amount, from, currency, asOf}`, `images[]`,
  `variants[]`, `fulfillment`, `purchase {mercadoPagoUrl, mercadoLibreUrl, inquiry}`, `featured`, `order`.
  Only `mpago.la`, `mpago.ar`, `*.mercadopago.com[.cc]` and `*.mercadolibre.com[.cc]` URLs validate.
  "Oficial/licenciado" wording requires `licensingEvidence`.
- **Blog** – `src/content/blog/<slug>.md`. Set `draft: true` to unpublish. A cover requires `imageRights: owner|licensed` and `coverAlt`.
- **Portfolio** – `src/content/portfolio/<slug>.md`: `title`, `type`, `date`, `summary`, `cover {src, alt}`, optional `character`, `franchise`, `gallery[]`, `credits[]`, `relatedVideos[]`.
- **Videos** – `pnpm sync:youtube`, then curate `category`, `featured`, `hidden`, `format` in `src/content/videos/youtube.json`.
- **Social** – `src/content/social/links.json`; only `status: "verified"` entries render.
- **Legal** – `src/content/legal/*.md`; set `reviewed: true` and remove `TODO(` markers after legal review.
- **Fixtures** – `fixture-*.md` files are labelled sample data. Delete them before launch (`pnpm release:check` enforces it).

## Deployment portability

Output is plain static files (`dist/`), deployable to any static host. The build also writes:

- `dist/_redirects` — 301s for 314 legacy WordPress URLs + English aliases (Netlify / Cloudflare Pages syntax). Astro additionally emits HTML redirect stubs, so hosts without `_redirects` (GitHub Pages, S3) still redirect.
- `dist/_headers` — `frame-ancestors`, `Referrer-Policy`, `Permissions-Policy`, `nosniff`, immutable caching for `/_astro/*` (Netlify / Cloudflare Pages). For other hosts, replicate them in the host config. The main CSP ships as a per-page `<meta>` with script/style hashes.

Nothing is deployed, no account is created and no DNS is changed by this repository. See `docs/free-tier-services.md` before enabling any provider.

## Documentation

- `docs/implementation-plan.md` — inspection findings, assumptions, risks, routes
- `docs/architecture.md` — FSD/Clean Architecture boundaries, extension points, design tokens
- `docs/dependency-audit.md` — exact versions, compatibility rationale, sources
- `docs/free-tier-services.md` — optional services, quotas, privacy, fallbacks
- `docs/content-migration.md` — provenance, authorization assumptions, redirects, human-review tasks
