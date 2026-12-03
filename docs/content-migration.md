# Content migration

Run date: **2026-12-02**. Machine-readable outputs: `migration/report.json`, `migration/redirects.json`,
`migration/media-manifest.json`.

## Source and method

- **Source:** public WordPress REST API of misarigami.com (`/wp-json/wp/v2`). `robots.txt` allows all
  crawling; requests were spaced 1 s apart with an identifying User-Agent. No WXR export or media archive
  was supplied. When one is available, re-run with `pnpm migrate:wp --wxr export.xml --download-media`
  (preferred: includes drafts, comments metadata and attachment credits).
- **Determinism:** the importer deletes and regenerates `src/content/blog/*.md` and writes sorted JSON, so
  re-runs produce identical output for identical input.
- **Safety:** HTML is treated as untrusted: sanitize-html (text-only allowlist; no images, iframes, scripts,
  styles or attributes other than `href` with http/https/mailto) → Turndown → Markdown. Links to the old
  domain and the Hostinger staging domain are rewritten to new routes.

## Authorization assumptions

1. The person commissioning the site acts for the owner, so the owner's **own written prose** published on
   misarigami.com is authorized for migration (preserved verbatim; titles keep their original casing).
2. **Images are not assumed authorized.** Sampled covers include stock/wallpaper files and press images
   (e.g. a `wallhere.com` wallpaper, Netflix and PlayStation press images). No blog image is published.
3. YouTube thumbnails of the owner's own channel (`UC5S8yIekHF46FBDHK2f0MgQ`, verified via the
   `@MISARIGAMI` handle page) were downloaded as local click-to-load posters and hero images.
4. No Instagram/TikTok content was fetched or copied; no follower counts are shown.

## Results

| Item                     | Count    | Status                                                                                                         |
| ------------------------ | -------- | -------------------------------------------------------------------------------------------------------------- |
| Posts discovered         | 96       | all converted                                                                                                  |
| Posts published          | 80       | prose verbatim                                                                                                 |
| Posts drafted for review | 16       | not in routes, sitemap, RSS or JSON-LD                                                                         |
| Pages discovered         | 9        | 1 (`que-hay-aqui`) imported to `src/content/pages/`; the contact page is not imported (lists private profiles) |
| Empty pages              | 5        | `portafolio`, `fotografia`, `ebooks`, `fandubs`, `proyecto-resiliencia` — nothing to migrate                   |
| Categories / tags used   | 32 / 182 | sentence-cased labels in `src/content/taxonomy/`                                                               |
| Cover images referenced  | 95       | cached (gitignored) with SHA-256, rights **unverified**                                                        |
| Inline images omitted    | 101      | listed in the manifest; 4 were hotlinked from `mail.google.com` and are inaccessible                           |
| Internal links rewritten | 8        |                                                                                                                |
| Dropped embeds           | 0        |                                                                                                                |
| Redirects                | 314      |                                                                                                                |

### Drafted posts (owner review required)

- Health/beauty advice: `12-tips-para-curar-labios-secos`, `como-eliminar-los-huecos-y-manchas-de-las-espinillas-acne`,
  `que-debes-evitar-ingerir-para-prevenir-el-acne`, `truco-para-adelgazar-hechizo`, `crioterapia-estetica`,
  `prevenciones-que-deberias-tomar-en-cuenta-con-el-coronavirus-covid-19`,
  `hablemos-de-enfoques-del-coronavirus-mas-alla-de-la-enfermedad-en-si`,
  `como-elegir-un-buen-dia-para-una-operacion-quirurgica`.
- Dated news/promotions (possibly partly third-party text): `cameronboycerip`, `vuelos-en-aviones-de-combate-para-turistas`,
  `aparece-finalmente-un-rival-para-netflix-gracias-a-disney`, `juego-gratis-pes2020-en-steam`,
  `muere-nina-prodigio-de-microsoft`, the three PS5 posts.

To publish one: review it, then set `draft: false` and remove its `reviewNotes`. Change the rules in
`scripts/lib/wp-transform.ts#REVIEW_RULES` if re-importing.

### Data anomaly handled

One post (`simplemente-tan-solo-gracias-a-ti-naci`) has `modified < published` in WordPress (scheduled
post). The importer omits `updatedAt` in that case; the schema rejects inverted dates.

## Redirect map

Full list: `migration/redirects.json` (also emitted as `dist/_redirects` and HTML stubs).

| Old URL                                    | New URL                   |
| ------------------------------------------ | ------------------------- |
| `/<post-slug>/` (80 published)             | `/blog/<post-slug>/`      |
| `/<post-slug>/` (16 drafts)                | `/blog/`                  |
| `/category/…/<slug>/` with published posts | `/blog/categoria/<slug>/` |
| other `/category/…`                        | `/blog/`                  |
| `/tag/<slug>/` with ≥ 2 published posts    | `/blog/etiqueta/<slug>/`  |
| other `/tag/…`                             | `/blog/`                  |
| `/que-hay-aqui/`                           | `/sobre-mi/`              |
| `/portafolio/`, `/fotografia/`             | `/portfolio/`             |
| `/contacto/`                               | `/contacto/` (same path)  |
| `/se-voluntario/`                          | `/contacto/`              |
| `/fandubs/`                                | `/videos/`                |
| `/ebooks/`                                 | `/blog/`                  |
| `/proyecto-resiliencia/`                   | `/sobre-mi/`              |
| `/politica-de-cookies/`                    | `/cookies/`               |

Not redirected (fall to the custom 404, which points to `/blog/`): date archives, `/author/…`, `/page/N/`,
`/wp-content/uploads/…` files.

**Broken-link report:** `pnpm audit:content` on the build found 0 broken internal references across 506
HTML files and 14,735 internal links/assets. External links inside old posts were kept as-is and not
crawled (to avoid hammering third parties); check them with a link checker after launch if wanted.

## Human-review tasks

1. **Images:** for each cover the owner owns or has licensed, run
   `pnpm migrate:promote <slug> --rights owner --alt "…" [--credit "Foto: …"]`. Alt text must describe
   the image's purpose.
2. **Hero alt text** in `src/app/config/home.ts` was drafted from the video frames and titles; confirm and
   set `altNeedsReview: false`.
3. **Drafted posts** (list above).
4. **About page:** the migrated "¿Qué somos?" text says "regida por 3 pilares, presentados a continuación"
   — the pillars were images on the old page and are not migrated. Edit `src/content/pages/que-hay-aqui.md`
   or approve as-is. The pull quote on `/sobre-mi/` is a verbatim sentence from that text.
5. **Social profiles** found on the old contact page (TikTok, Twitch, X, Facebook, Pinterest) are stored as
   `discovered` and hidden; confirm each (`status: "verified"`). Others listed there (LinkedIn with a legal
   name, KakaoTalk, Peoople, Messenger, Reddit, Telegram, PayPal) were intentionally not imported.
6. **Legal pages** are templates (`reviewed: false`, `TODO(` markers) — legal review needed. The old legal
   page referenced a previous domain and the owner's legal name; it was not migrated.
7. **Default social image** `public/og-default.png` is a generated typographic placeholder; replace with an
   owner-approved image and create `public/og-default.approved`.
8. **Comments** were not migrated (not exposed in a reusable form); a WXR export would include them.
