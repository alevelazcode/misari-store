# Architecture

Static-first Astro 7 site. Zero client framework; ~7 KB of first-party JavaScript total, loaded only on
pages that need it (contact form, filters, lightbox, media activation). Everything else is HTML + CSS.

## Layers (Feature-Sliced Design adapted to Astro)

```text
src/
  app/          config (site, navigation, home), layouts, global CSS tokens, build integration
  pages/        Astro routes — composition only, no business rules
  widgets/      page-scale sections: site header/footer, hero, page header, blog feed, legal page
  features/     user-facing behaviour: collection-filter, media-consent, contact-form,
                purchase-actions, lightbox (each: model/ = pure TS, ui/ = Astro)
  entities/     domain types: article, cosplay-project, product, video, social
                (model/schema.ts = Zod schema factory, model/queries.ts = collection access, ui/ = cards)
  shared/       ui primitives (Icon, ExternalLink, SectionHeading, EmptyState, Breadcrumbs, JsonLd),
                lib (url safety, formatting, SEO/JSON-LD, CSP, visibility, sorting)
  content/      local Markdown/JSON content
  content.config.ts  collections wired to the entity schemas
```

Import direction: `pages → widgets → features → entities → shared` (never upwards). `app/` config is
read by any layer. Pure logic lives in `model/` files with no Astro imports, so it is unit-tested directly;
only `*/queries.ts` and `shared/lib/content/runtime.ts` touch `astro:content` / `astro:env`.

## Extension points (ports & adapters)

| Port                  | Location                                                                                   | Add a provider by…                                                                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ContactFormProvider` | `features/contact-form/model/provider.ts`                                                  | adding a branch in `resolveContactProvider` (form attributes, hidden fields, honeypot, encoding) and a case in `interpretResponse`; add its origin to `buildCspDirectives` |
| Media embeds          | `features/media-consent/model/embeds.ts` + `activate.ts`                                   | adding an `EmbedProvider`, URL builder from a validated ID, notice text, and its frame host in `shared/lib/security/csp.ts`                                                |
| Outbound commerce     | `shared/lib/url/safe-url.ts` (`HostRule[]`) + `features/purchase-actions/model/actions.ts` | adding a host rule list and an action kind; the product schema field validates against the same rules                                                                      |
| Content source        | `scripts/migrate/wp-import.ts` (`readRestSource`, `readWxr`)                               | adding a reader that returns `RawPost[]`; the transform is shared                                                                                                          |

No DI container, service locator or generic repository: collections are queried through small typed
functions, and providers are selected from environment configuration at build time.

## Content visibility

`shared/lib/content/visibility.ts#isPublic`: drafts never render; `fixture: true` entries render only with
`SHOW_FIXTURES=true`. Every collection query uses it, so drafts/fixtures are also absent from the sitemap,
RSS and JSON-LD. Collections are always sorted explicitly (`byDateDesc` with an id tiebreak, or `order`).

## Security model

- CSP: Astro `security.csp` emits a per-page `<meta>` with hashes for every script/style. Extra directives
  come from `buildCspDirectives` (unit-tested): `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`,
  `frame-src` limited to youtube-nocookie / instagram / tiktok, `form-action`/`connect-src` include Formspree
  only when it is configured. `frame-ancestors` and other headers ship in `_headers`.
- No inline `style=` attributes (verified on build output) and no `set:html` with untrusted input; JSON-LD
  escapes `<`.
- Every outbound URL passes `parseHttpsUrl`/`safeExternalHref` (https only, no credentials, allowlisted
  hosts). External links use `target="_blank" rel="noopener noreferrer"` plus screen-reader text;
  `pnpm audit:content` fails otherwise.
- Imported WordPress HTML is reduced by sanitize-html to a text-only allowlist before Turndown; images and
  iframes never pass through. The audit fails if raw HTML appears in blog Markdown.
- Third-party media: nothing is requested before the visitor clicks; e2e tests assert zero external
  requests on page load.

## Design system ("soft magic")

Direction: Raycast/Apple precision (floating glass nav, hairline borders, 24–40 px radii, tight display
type, bento grids, segmented controls) with Misari's kawaii / mystical / ethereal palette and an original
mascot, **Misari Kitty** (`shared/ui/MisariKitty.astro`, drawn for this site — not based on any existing
character). Everything is Tailwind CSS 4: tokens in `@theme`, reusable patterns as `@utility`
(`btn*`, `card`, `glass`, `chip`, `spotlight`, `border-magic`, `text-magic`, `reveal`, `prose-soft`,
`container-page`, `section-y`), custom variants (`hocus`, `pointer-fine`), and modern CSS:
`@property` (animated conic border), scroll-driven animations (`animation-timeline: view()`, guarded by
`@supports`), `@starting-style` + `transition-behavior: allow-discrete` (popover menu), container queries
(product cards), `:has()`, `::details-content` + `interpolate-size` (accordions), typed `attr()` for
cross-document view-transition morphs (card → product page), `color-mix()`, CSS masks, scroll-snap gallery.
Fraunces uses its SOFT axis for rounded, friendly serifs.

| Pair                                                                                                                                   | Ratio                              |
| -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| ink `#231a2e` / canvas `#fdf8fc`                                                                                                       | 15.90                              |
| muted `#625a6e` / canvas · / mist `#f5effd`                                                                                            | 6.24 · 5.81                        |
| orchid `#6a3cc0` / canvas · white on orchid                                                                                            | 6.62 · 6.95 (8.56 hover `#5a2fae`) |
| sakura `#c2306f` / canvas · white on sakura                                                                                            | 5.07 · 5.32                        |
| gradient text stops `#7b4bd6` → `#c2306f`                                                                                              | 5.24 → 5.07                        |
| badge ink/bg: stock `#1f6b55/#dcf5ec`, order `#5e35a8/#efe6ff`, pre `#1f5a99/#e1efff`, out `#5f5868/#eeeaf2`, butter `#8a5a00/#fff3d1` | 5.56 / 6.83 / 6.04 / 5.74 / 5.36   |
| night-ink `#f5f0ff` · night-muted `#cbbfe0` · moon `#e9d5ff` on night `#1b1326`                                                        | 16.09 · 10.33 · 13.21              |
| line-strong `#8b7a9c` / canvas (form borders)                                                                                          | 3.73                               |

Pointer glow (`spotlight`) is driven by `shared/lib/dom/spotlight.ts`, which writes CSS variables through
the CSSOM — allowed by the CSP, unlike inline `style` attributes.

Motion: CSS only — entrance fades, scroll reveals, slow aurora drift, twinkling stars, floating mascot,
shine on primary buttons, spring hover on cards, cross-document View Transitions. All of it is disabled
under `prefers-reduced-motion` (axe runs in that mode so contrast is measured on final states).
