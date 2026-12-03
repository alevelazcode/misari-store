import { writeFile } from 'node:fs/promises';
import type { AstroIntegration } from 'astro';

type Redirect = { from: string; to: string };

/**
 * Emits portable host files after build:
 * - `_redirects` (Netlify / Cloudflare Pages syntax) with real 301s for legacy URLs.
 *   Astro additionally generates HTML redirect pages so any static host works.
 * - `_headers` with security headers that cannot be set from a <meta> tag
 *   (frame-ancestors, Referrer-Policy, Permissions-Policy, nosniff).
 */
export function staticHostFiles(options: {
  redirects: Redirect[];
  aliases: Record<string, string>;
}): AstroIntegration {
  return {
    name: 'misari:static-host-files',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const lines = [
          ...Object.entries(options.aliases).map(([from, to]) => `${from}/ ${to} 301`),
          ...options.redirects.map((r) => `${r.from} ${r.to} 301`),
        ];
        await writeFile(new URL('_redirects', dir), `${lines.join('\n')}\n`);

        const headers = [
          '/*',
          "  Content-Security-Policy: frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
          '  Referrer-Policy: strict-origin-when-cross-origin',
          '  X-Content-Type-Options: nosniff',
          '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
          '  Cross-Origin-Opener-Policy: same-origin',
          '',
          '/_astro/*',
          '  Cache-Control: public, max-age=31536000, immutable',
          '',
        ];
        await writeFile(new URL('_headers', dir), headers.join('\n'));
        logger.info(`wrote _redirects (${lines.length} rules) and _headers`);
      },
    },
  };
}
