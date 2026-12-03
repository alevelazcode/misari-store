import type { APIContext } from 'astro';
import { DEPLOY_ENV } from 'astro:env/server';

/** Production allows crawling; previews and local builds are never indexable. */
export function GET(context: APIContext) {
  const sitemap = new URL('/sitemap-index.xml', context.site).href;
  const body =
    DEPLOY_ENV === 'production'
      ? `User-agent: *\nAllow: /\nDisallow: /contacto/gracias/\n\nSitemap: ${sitemap}\n`
      : `# Non-production build (DEPLOY_ENV=${DEPLOY_ENV}): do not index.\nUser-agent: *\nDisallow: /\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
