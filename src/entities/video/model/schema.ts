import { z } from 'astro/zod';

export const videoCategories = [
  'cosplay',
  'unboxing',
  'vlogs',
  'espiritualidad',
  'mascotas',
  'otros',
] as const;
export const videoCategoryLabels: Record<(typeof videoCategories)[number], string> = {
  cosplay: 'Cosplay',
  unboxing: 'Unboxing y reseñas',
  vlogs: 'Vlogs y eventos',
  espiritualidad: 'Espiritualidad',
  mascotas: 'Mascotas',
  otros: 'Otros',
};

export const videoSchema = z.object({
  platform: z.literal('youtube'),
  /** YouTube video ID */
  id: z.string().regex(/^[\w-]{11}$/),
  title: z.string().min(1),
  publishedAt: z.coerce.date(),
  category: z.enum(videoCategories).default('otros'),
  /** YouTube Shorts are vertical (9:16); posters are centre-cropped accordingly. */
  format: z.enum(['short', 'landscape']).default('landscape'),
  featured: z.boolean().default(false),
  /** Hidden entries stay in the file (so sync keeps curation) but are never rendered. */
  hidden: z.boolean().default(false),
  /** Relative to src/assets/videos/ ; downloaded by `pnpm sync:youtube`. */
  poster: z
    .string()
    .regex(/^[\w-]{11}\.jpg$/)
    .optional(),
});

export type VideoData = z.infer<typeof videoSchema>;
