import { z } from 'astro/zod';
import { safeExternalHref, type HostRule } from '@/shared/lib/url/safe-url.ts';

/** Image schema factory: Astro's `image()` at build time, a stub in unit tests. */
export type ImageSchema<T extends z.ZodType = z.ZodType> = () => T;

/** https URL restricted to an allowlist of hosts; normalises the value. */
export const allowlistedUrl = (rules: readonly HostRule[], label: string) =>
  z.string().transform((value, ctx) => {
    const href = safeExternalHref(value, rules);
    if (!href) {
      ctx.addIssue({
        code: 'custom',
        message: `${label}: must be an https URL on ${rules.map((r) => r.label).join(', ')}`,
      });
      return z.NEVER;
    }
    return href;
  });

export const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'lowercase-kebab-case slug expected');

export const creditSchema = z.object({
  role: z.string().min(2),
  name: z.string().min(1),
  url: z.url({ protocol: /^https$/ }).optional(),
});

/** Visibility flags shared by every publishable entity. */
export const publishFlags = {
  draft: z.boolean().default(false),
  /** Development-only sample data. Never rendered unless SHOW_FIXTURES=true. */
  fixture: z.boolean().default(false),
};

export const seoSchema = z
  .object({
    title: z.string().max(70).optional(),
    description: z.string().max(170).optional(),
    noindex: z.boolean().default(false),
  })
  .optional();

/** Claims we never allow without evidence (Spanish + English variants). */
export const UNVERIFIED_CLAIM =
  /\b(oficial(es)?|licenciad[oa]s?|official|licensed|original(es)? garantizad)/i;
