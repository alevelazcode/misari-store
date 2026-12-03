import { existsSync, readFileSync } from 'node:fs';
import { defineConfig, envField, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { staticHostFiles } from './src/app/integrations/static-host-files.ts';
import { buildCspDirectives } from './src/shared/lib/security/csp.ts';

// Astro does not load .env into process.env for the config file itself.
if (existsSync('.env')) process.loadEnvFile('.env');

const SITE_URL = process.env.SITE_URL || 'https://misarigami.com';
const contactProvider = process.env.PUBLIC_CONTACT_PROVIDER ?? 'none';
const showFixtures = process.env.SHOW_FIXTURES === 'true';

if (showFixtures && process.env.DEPLOY_ENV === 'production') {
  throw new Error(
    'Refusing to build: SHOW_FIXTURES=true with DEPLOY_ENV=production would publish development fixtures.',
  );
}

type LegacyRedirect = { from: string; to: string };
const legacyRedirects: LegacyRedirect[] = existsSync('migration/redirects.json')
  ? (JSON.parse(readFileSync('migration/redirects.json', 'utf8')) as LegacyRedirect[])
  : [];

/** English aliases and old WordPress pages → Spanish routes. */
const routeAliases: Record<string, string> = {
  '/about': '/sobre-mi/',
  '/que-hay-aqui': '/sobre-mi/',
  '/shop': '/tienda/',
  '/contact': '/contacto/',
  '/privacy': '/privacidad/',
  '/terms': '/terminos/',
  '/portafolio': '/portfolio/',
  '/fotografia': '/portfolio/',
  '/politica-de-cookies': '/cookies/',
};

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory' },
  // No code blocks are published; Shiki's inline styles would conflict with the CSP.
  markdown: { syntaxHighlight: false },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  redirects: {
    ...routeAliases,
    ...Object.fromEntries(legacyRedirects.map((r) => [r.from.replace(/\/$/, ''), r.to])),
  },
  integrations: [
    sitemap({
      filter: (page) => !/\/(contacto\/gracias|404)\/?$/.test(page),
    }),
    staticHostFiles({ redirects: [...legacyRedirects], aliases: routeAliases }),
  ],
  image: {
    // Only local, owner-controlled assets are processed. No remote image domains.
    domains: [],
  },
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Fraunces',
      cssVariable: '--font-fraunces',
      fallbacks: ['Georgia', 'serif'],
      // "soft" files carry the wght + SOFT axes (rounded, kawaii-friendly serifs).
      options: {
        variants: [
          {
            src: ['@fontsource-variable/fraunces/files/fraunces-latin-soft-normal.woff2'],
            weight: '100 900',
            style: 'normal',
          },
          {
            src: ['@fontsource-variable/fraunces/files/fraunces-latin-soft-italic.woff2'],
            weight: '100 900',
            style: 'italic',
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Nunito Sans',
      cssVariable: '--font-nunito',
      fallbacks: ['system-ui', 'sans-serif'],
      options: {
        variants: [
          {
            src: ['@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2'],
            weight: '200 1000',
            style: 'normal',
          },
          {
            src: ['@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-italic.woff2'],
            weight: '200 1000',
            style: 'italic',
          },
        ],
      },
    },
  ],
  security: {
    csp: {
      directives: buildCspDirectives({ contactProvider }),
      scriptDirective: {
        // Instagram's official embed script is injected only after explicit activation.
        resources: ["'self'", 'https://www.instagram.com'],
      },
    },
  },
  env: {
    schema: {
      PUBLIC_CONTACT_PROVIDER: envField.enum({
        context: 'server',
        access: 'public',
        values: ['none', 'formspree', 'netlify'],
        default: 'none',
      }),
      PUBLIC_FORMSPREE_FORM_ID: envField.string({
        context: 'server',
        access: 'public',
        optional: true,
      }),
      PUBLIC_CONTACT_EMAIL: envField.string({
        context: 'server',
        access: 'public',
        optional: true,
      }),
      SHOW_FIXTURES: envField.boolean({ context: 'server', access: 'public', default: false }),
      DEPLOY_ENV: envField.enum({
        context: 'server',
        access: 'public',
        values: ['development', 'preview', 'production'],
        default: 'development',
      }),
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
