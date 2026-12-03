/**
 * Outbound URL safety. Every external href rendered by the site goes through
 * one of these helpers, so unsafe schemes (javascript:, data:, vbscript:)
 * and non-allowlisted hosts can never reach the DOM.
 */

export type HostRule = { readonly label: string; readonly test: (hostname: string) => boolean };

/** Parses an absolute https URL; returns null for anything else. */
export function parseHttpsUrl(value: string | undefined | null): URL | null {
  if (!value) return null;
  const trimmed = value.trim();
  // Reject control chars / whitespace tricks before URL normalisation hides them.
  if (/[\u0000-\u001f\u007f\s]/.test(trimmed)) return null;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;
  return url;
}

export function isAllowedHost(url: URL, rules: readonly HostRule[]): boolean {
  const host = url.hostname.toLowerCase();
  return rules.some((rule) => rule.test(host));
}

/** Returns the normalised href when https + allowlisted, otherwise null. */
export function safeExternalHref(
  value: string | undefined | null,
  rules: readonly HostRule[],
): string | null {
  const url = parseHttpsUrl(value);
  return url && isAllowedHost(url, rules) ? url.href : null;
}

const exact =
  (...hosts: string[]): HostRule['test'] =>
  (h) =>
    hosts.includes(h);
const domainOrSub =
  (pattern: RegExp): HostRule['test'] =>
  (h) =>
    pattern.test(h);

/** Mercado Pago "Link de pago" short links and mercadopago.com[.cc] pages. */
export const MERCADO_PAGO_HOSTS: readonly HostRule[] = [
  { label: 'mpago.la', test: exact('mpago.la') },
  { label: 'mpago.ar', test: exact('mpago.ar') },
  {
    label: 'mercadopago.com(.cc)',
    test: domainOrSub(/^([a-z0-9-]+\.)*mercadopago\.com(\.[a-z]{2})?$/),
  },
];

/** Mercado Libre listings, stores and seller profiles (any country site). */
export const MERCADO_LIBRE_HOSTS: readonly HostRule[] = [
  {
    label: 'mercadolibre.com(.cc) / mercadolivre.com.br',
    test: domainOrSub(/^([a-z0-9-]+\.)*(mercadolibre\.com(\.[a-z]{2})?|mercadolivre\.com\.br)$/),
  },
];

export const YOUTUBE_HOSTS: readonly HostRule[] = [
  { label: 'youtube.com', test: exact('www.youtube.com', 'youtube.com', 'm.youtube.com') },
  { label: 'youtu.be', test: exact('youtu.be') },
];
export const INSTAGRAM_HOSTS: readonly HostRule[] = [
  { label: 'instagram.com', test: exact('www.instagram.com', 'instagram.com') },
];
export const TIKTOK_HOSTS: readonly HostRule[] = [
  { label: 'tiktok.com', test: exact('www.tiktok.com', 'tiktok.com') },
];

/** Social profile hosts accepted in src/content/social/links.json. */
export const SOCIAL_PROFILE_HOSTS: readonly HostRule[] = [
  ...YOUTUBE_HOSTS,
  ...INSTAGRAM_HOSTS,
  ...TIKTOK_HOSTS,
  { label: 'twitch.tv', test: exact('www.twitch.tv', 'twitch.tv') },
  {
    label: 'x.com / twitter.com',
    test: exact('x.com', 'twitter.com', 'www.x.com', 'www.twitter.com'),
  },
  { label: 'facebook.com', test: exact('www.facebook.com', 'facebook.com', 'm.me') },
  { label: 'pinterest', test: domainOrSub(/^([a-z]+\.)?pinterest\.(com|es|com\.ar)$/) },
  { label: 'linkedin.com', test: exact('www.linkedin.com', 'linkedin.com') },
  { label: 'reddit.com', test: exact('www.reddit.com', 'reddit.com') },
  { label: 't.me', test: exact('t.me') },
  { label: 'kakao', test: exact('open.kakao.com') },
  { label: 'peoople.app', test: exact('peoople.app') },
  { label: 'misarigami.com', test: exact('misarigami.com', 'www.misarigami.com') },
];

/** Extracts an 11-char YouTube video ID from common URL shapes, or validates a bare ID. */
export function youTubeVideoId(input: string): string | null {
  if (/^[\w-]{11}$/.test(input)) return input;
  const url = parseHttpsUrl(input);
  if (!url || !isAllowedHost(url, YOUTUBE_HOSTS)) return null;
  const candidate =
    url.hostname === 'youtu.be'
      ? url.pathname.slice(1)
      : (url.searchParams.get('v') ??
        /^\/(?:shorts|embed|live)\/([\w-]{11})/.exec(url.pathname)?.[1] ??
        '');
  return /^[\w-]{11}$/.test(candidate) ? candidate : null;
}

/** Extracts the numeric TikTok post ID from a public video URL. */
export function tikTokVideoId(input: string): string | null {
  const url = parseHttpsUrl(input);
  if (!url || !isAllowedHost(url, TIKTOK_HOSTS)) return null;
  return /^\/@[\w.-]+\/video\/(\d{8,25})\/?$/.exec(url.pathname)?.[1] ?? null;
}

/** Validates an Instagram post/reel URL and returns its canonical form. */
export function instagramPermalink(input: string): string | null {
  const url = parseHttpsUrl(input);
  if (!url || !isAllowedHost(url, INSTAGRAM_HOSTS)) return null;
  const m = /^\/(p|reel|tv)\/([\w-]{5,})\/?$/.exec(url.pathname);
  return m ? `https://www.instagram.com/${m[1]}/${m[2]}/` : null;
}
