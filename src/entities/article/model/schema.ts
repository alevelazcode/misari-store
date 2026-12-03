import { z } from 'astro/zod';
import { publishFlags, seoSchema, type ImageSchema } from '@/shared/lib/content/schema-helpers.ts';

export const imageRights = z.enum(['unverified', 'owner', 'licensed']);

export const blogPostSchema = <T extends z.ZodType>(image: ImageSchema<T>) =>
  z
    .object({
      title: z.string().min(1),
      description: z.string().min(1).max(200),
      publishedAt: z.coerce.date(),
      updatedAt: z.coerce.date().optional(),
      categories: z.array(z.string()).default([]),
      tags: z.array(z.string()).default([]),
      ...publishFlags,
      reviewNotes: z.array(z.string()).default([]),
      imageRights: imageRights.default('unverified'),
      cover: image().optional(),
      coverAlt: z.string().optional(),
      coverCredit: z.string().optional(),
      legacy: z.object({ wpId: z.number().int(), url: z.url() }).optional(),
      seo: seoSchema,
    })
    .superRefine((post, ctx) => {
      if (post.cover && !post.coverAlt?.trim()) {
        ctx.addIssue({ code: 'custom', path: ['coverAlt'], message: 'cover requires coverAlt' });
      }
      if (post.cover && post.imageRights === 'unverified') {
        ctx.addIssue({
          code: 'custom',
          path: ['imageRights'],
          message: 'a cover may only be set once rights are "owner" or "licensed"',
        });
      }
      if (post.updatedAt && post.updatedAt < post.publishedAt) {
        ctx.addIssue({
          code: 'custom',
          path: ['updatedAt'],
          message: 'updatedAt precedes publishedAt',
        });
      }
    });

export const categorySchema = z.object({
  label: z.string().min(1),
  parent: z.string().nullable().default(null),
  legacyUrl: z.string().optional(),
  description: z.string().optional(),
});

export const tagSchema = z.object({ label: z.string().min(1), legacyUrl: z.string().optional() });

export const pageCopySchema = z.object({
  title: z.string(),
  sourceUrl: z.url(),
  retrievedAt: z.string(),
  updatedAt: z.coerce.date().optional(),
});

/** Legal/policy templates. `reviewed: false` shows a draft notice and fails `pnpm release:check`. */
export const legalDocSchema = z.object({
  title: z.string(),
  description: z.string().max(170),
  reviewed: z.boolean().default(false),
  updatedAt: z.coerce.date(),
});
