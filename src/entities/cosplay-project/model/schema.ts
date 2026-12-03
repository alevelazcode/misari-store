import { z } from 'astro/zod';
import {
  creditSchema,
  publishFlags,
  seoSchema,
  type ImageSchema,
} from '@/shared/lib/content/schema-helpers.ts';

export const projectTypes = [
  'cosplay',
  'sesion-de-fotos',
  'maquillaje',
  'utileria',
  'confeccion',
] as const;
export const projectTypeLabels: Record<(typeof projectTypes)[number], string> = {
  cosplay: 'Cosplay',
  'sesion-de-fotos': 'Sesión de fotos',
  maquillaje: 'Maquillaje',
  utileria: 'Utilería',
  confeccion: 'Confección',
};

const galleryItem = <T extends z.ZodType>(image: ImageSchema<T>) =>
  z.object({
    src: image(),
    alt: z.string().min(3),
    /** Set true when alt text was machine-suggested and awaits human review. */
    altNeedsReview: z.boolean().default(false),
    caption: z.string().optional(),
    credit: z.string().optional(),
  });

export const cosplayProjectSchema = <T extends z.ZodType>(image: ImageSchema<T>) =>
  z.object({
    title: z.string().min(1),
    character: z.string().optional(),
    franchise: z.string().optional(),
    type: z.enum(projectTypes),
    date: z.coerce.date(),
    summary: z.string().min(1).max(240),
    cover: galleryItem(image),
    gallery: z.array(galleryItem(image)).default([]),
    credits: z.array(creditSchema).default([]),
    /** IDs from src/content/videos/youtube.json */
    relatedVideos: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    featured: z.boolean().default(false),
    sourceUrl: z.url().optional(),
    ...publishFlags,
    seo: seoSchema,
  });
