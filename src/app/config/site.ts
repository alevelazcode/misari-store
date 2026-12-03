/**
 * Site-wide, non-secret configuration. Locale and currency are configurable
 * defaults (es-AR / ARS), not business assumptions baked into components.
 */
export const siteConfig = {
  name: 'Misari Gami',
  shortName: 'Misari',
  lang: 'es',
  locale: 'es-AR',
  ogLocale: 'es_AR',
  currency: 'ARS',
  timeZone: 'America/Argentina/Buenos_Aires',
  tagline: 'Cosplay, videos, letras y pequeños tesoros',
  description:
    'Misari Gami: creadora de contenido, cosplayer, escritora y youtuber. Portfolio de cosplay, videos, blog y tienda.',
  /** Default social card. Replace with an owner-approved image (see docs/content-migration.md). */
  defaultOgImage: '/og-default.png',
  youtube: {
    channelId: 'UC5S8yIekHF46FBDHK2f0MgQ',
    handleUrl: 'https://www.youtube.com/@MISARIGAMI',
  },
} as const;

export type SiteConfig = typeof siteConfig;
