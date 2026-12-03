/**
 * Builds the non-script/style CSP directives. Astro adds hashed `script-src`
 * and `style-src` itself (see `security.csp` in astro.config.ts).
 *
 * Kept as a pure function so the allowlist is unit-tested and the smallest
 * possible set of third-party hosts is granted.
 */
export type CspInput = { contactProvider: string };

/** Hosts that may be framed after the visitor explicitly activates an embed. */
export const EMBED_FRAME_HOSTS = [
  'https://www.youtube-nocookie.com',
  'https://www.instagram.com',
  'https://www.tiktok.com',
] as const;

export const FORMSPREE_ORIGIN = 'https://formspree.io';

type DirectiveName =
  | 'default-src'
  | 'img-src'
  | 'font-src'
  | 'connect-src'
  | 'frame-src'
  | 'media-src'
  | 'object-src'
  | 'base-uri'
  | 'form-action'
  | 'upgrade-insecure-requests';
export type CspDirectiveString = `${DirectiveName}${string}`;

export function buildCspDirectives({ contactProvider }: CspInput): CspDirectiveString[] {
  const formTargets = ["'self'"];
  const connectTargets = ["'self'"];
  if (contactProvider === 'formspree') {
    formTargets.push(FORMSPREE_ORIGIN);
    connectTargets.push(FORMSPREE_ORIGIN);
  }
  return [
    "default-src 'self'",
    "img-src 'self' data: https://www.instagram.com https://*.cdninstagram.com",
    "font-src 'self'",
    `connect-src ${connectTargets.join(' ')}`,
    `frame-src ${EMBED_FRAME_HOSTS.join(' ')}`,
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    `form-action ${formTargets.join(' ')}`,
    'upgrade-insecure-requests',
  ];
}
