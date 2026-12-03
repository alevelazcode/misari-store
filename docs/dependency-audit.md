# Dependency audit

Verified against the npm registry on **2026-12-02** (`npm view <pkg> version|time|peerDependencies|engines`).
All versions are pinned exactly in `package.json`; `pnpm-lock.yaml` is the only lockfile. pnpm reported
"Lockfile passes supply-chain policies"; `pnpm audit` and `pnpm audit --prod`: **no known vulnerabilities**.

## Toolchain

| Tool    | Version                  | Notes                                                                                                                                         |
| ------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js | ≥ 22.23.4 (dev: 24.16.0) | Astro 7.4.14 `engines.node` is `>=22.23.4` (the brief's 22.22.0 baseline is outdated). Native TS type-stripping runs the scripts without tsx. |
| pnpm    | 12.25.1                  | `latest` dist-tag; pinned via `packageManager`, installed with Corepack.                                                                      |

## Runtime dependencies

| Package                          | Version | Released   | Why                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------- | ------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| astro                            | 7.4.14  | 2026-12-01 | Framework; static output, content layer, Fonts API, CSP. [Upgrade guide](https://docs.astro.build/en/upgrade-astro/)                                                                                                                                                                                                                                                                                                                   |
| @astrojs/sitemap                 | 3.7.7   | 2026-12-01 | Official sitemap integration. [Docs](https://docs.astro.build/en/guides/integrations-guide/sitemap/)                                                                                                                                                                                                                                                                                                                                   |
| @astrojs/rss                     | 4.0.20  | 2026-12-01 | Blog RSS                                                                                                                                                                                                                                                                                                                                                                                                                               |
| tailwindcss / @tailwindcss/vite  | 4.3.5   | 2026-11-06 | Tailwind 4 through the Vite plugin (peer `vite ^5–8`; Astro bundles Vite 8.4). The deprecated `@astrojs/tailwind` is **not** used. [Docs](https://docs.astro.build/en/guides/styling/)                                                                                                                                                                                                                                                 |
| @fontsource-variable/fraunces    | 5.3.0   | 2026-07-19 | Self-hosted variable WOFF2, SIL OFL 1.1                                                                                                                                                                                                                                                                                                                                                                                                |
| @fontsource-variable/nunito-sans | 5.3.0   | 2026-07-19 | Self-hosted variable WOFF2, SIL OFL 1.1                                                                                                                                                                                                                                                                                                                                                                                                |
| cookie                           | 2.0.2   | 2026-11-05 | **Not used directly.** Same range Astro declares (`^2.0.2`). Astro's static prerenderer imports `cookie` from the project root; with pnpm's strict layout it is otherwise unresolvable from the root, and on the dev machine Node walked up to an unrelated CJS `~/node_modules/cookie` and the build crashed (`Named export 'parseCookie' not found`). Declaring it makes the build hermetic. Remove when Astro fixes the resolution. |

## Development dependencies

| Package                                            | Version                | Why / compatibility                                                                                                                                                   |
| -------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| typescript                                         | **6.0.3**              | Latest is 7.0.2, but `@astrojs/check@0.9.12` peers `^5 \|\| ^6` and `typescript-eslint@8.74.0` peers `>=4.8.4 <6.1.0`. 6.0.3 is the newest version all tools support. |
| @astrojs/check                                     | 0.9.12                 | `astro check`                                                                                                                                                         |
| vitest                                             | 5.1.2                  | Unit tests through `getViteConfig` (peer vite ^6–8)                                                                                                                   |
| @playwright/test                                   | 1.65.2                 | E2E, screenshots                                                                                                                                                      |
| @axe-core/playwright                               | 4.14.1                 | Automated WCAG checks                                                                                                                                                 |
| eslint / @eslint/js                                | 10.16.0 / 10.0.1       | Flat config                                                                                                                                                           |
| typescript-eslint                                  | 8.74.0                 | Strict preset                                                                                                                                                         |
| eslint-plugin-astro                                | 3.2.3                  | Peers eslint ≥10. Its optional `eslint-plugin-jsx-a11y` peer (6.10.2) only supports eslint ≤9, so it was removed; accessibility is covered by axe + manual checks.    |
| globals                                            | 17.15.0                | ESLint globals                                                                                                                                                        |
| prettier / prettier-plugin-astro                   | 3.10.1 / 1.1.2         | Formatting                                                                                                                                                            |
| sanitize-html                                      | 2.18.2                 | Migration: untrusted HTML allowlist (MIT)                                                                                                                             |
| turndown                                           | 7.2.5                  | Migration: HTML → Markdown (MIT)                                                                                                                                      |
| fast-xml-parser                                    | 5.12.1                 | WXR export + YouTube RSS parsing                                                                                                                                      |
| sharp                                              | 0.35.6                 | Brand asset generation script (also Astro's image service)                                                                                                            |
| @types/node, @types/sanitize-html, @types/turndown | 24.19.4, 2.16.2, 5.0.6 | Types (Node 24 line)                                                                                                                                                  |

## Deliberately not installed

- React / Svelte: no island needs a client framework (menu = native Popover, gallery = `<dialog>`,
  filters/forms = ~100 lines of vanilla TS each).
- `@astrojs/mdx`: migrated content is plain Markdown.
- Analytics, animation runtimes (GSAP), icon packs, UI kits.
- `@astrojs/tailwind` (deprecated for Tailwind 4).

## Notable Astro 7 behaviours relied on

- `astro preview` keeps a lock file / single instance; Playwright starts it with `--ignore-lock`.
- SVG sources are not rasterized unless `image.dangerouslyProcessSVG` is set; kept off (fixtures are WebP).
- `security.csp` is stable (since 6.0) and incompatible with Shiki; Markdown syntax highlighting is
  disabled because no code is published.
