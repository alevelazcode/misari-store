import { z } from 'astro/zod';
import { allowlistedUrl } from '@/shared/lib/content/schema-helpers.ts';
import { SOCIAL_PROFILE_HOSTS } from '@/shared/lib/url/safe-url.ts';

export const socialPlatforms = [
  'youtube',
  'instagram',
  'tiktok',
  'twitch',
  'x',
  'facebook',
  'pinterest',
  'linkedin',
  'reddit',
  'telegram',
  'kakaotalk',
  'peoople',
  'messenger',
] as const;

export const socialLinkSchema = z.object({
  platform: z.enum(socialPlatforms),
  label: z.string(),
  handle: z.string().optional(),
  url: allowlistedUrl(SOCIAL_PROFILE_HOSTS, 'social url'),
  /**
   * verified   → supplied/confirmed by the owner; rendered.
   * discovered → found on the old site, awaiting owner confirmation; never rendered.
   */
  status: z.enum(['verified', 'discovered']),
  source: z.string(),
  order: z.number().int().default(100),
});

/** Curated public posts for official embeds (Instagram oEmbed / TikTok Embed Player). */
export const socialPostSchema = z.object({
  platform: z.enum(['instagram', 'tiktok']),
  url: z.url({ protocol: /^https$/ }),
  title: z.string().min(1),
  /** Owner-authorized local poster in src/assets/social/ (optional). */
  poster: z.string().optional(),
  posterAlt: z.string().optional(),
  publishedAt: z.coerce.date().optional(),
  featured: z.boolean().default(false),
  /** Set by `pnpm sync:instagram` after oEmbed confirms the owner is the author. */
  verifiedAt: z.coerce.date().optional(),
});
