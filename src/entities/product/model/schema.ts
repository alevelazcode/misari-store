import { z } from 'astro/zod';
import {
  allowlistedUrl,
  creditSchema,
  publishFlags,
  seoSchema,
  UNVERIFIED_CLAIM,
  type ImageSchema,
} from '@/shared/lib/content/schema-helpers.ts';
import { MERCADO_LIBRE_HOSTS, MERCADO_PAGO_HOSTS } from '@/shared/lib/url/safe-url.ts';

export const productCategories = ['pokemon', 'maquillaje', 'cosplay', 'pelucas', 'prints'] as const;
export const productCategoryLabels: Record<(typeof productCategories)[number], string> = {
  pokemon: 'Pokémon importado',
  maquillaje: 'Maquillaje',
  cosplay: 'Cosplay y accesorios',
  pelucas: 'Pelucas',
  prints: 'Prints de cosplay',
};

export { availabilityLabels, availabilityStates } from './availability.ts';
import { availabilityStates } from './availability.ts';

export const productSchema = <T extends z.ZodType>(image: ImageSchema<T>) =>
  z
    .object({
      title: z.string().min(1),
      category: z.enum(productCategories),
      summary: z.string().min(1).max(240),
      /** Omit to show "Consultar precio". Amount is in `currency` (default ARS). */
      price: z
        .object({
          amount: z.number().positive(),
          /** Show "Desde" when variants have different prices. */
          from: z.boolean().default(false),
          currency: z
            .string()
            .regex(/^[A-Z]{3}$/)
            .default('ARS'),
          /** Date the price was last confirmed by the seller. */
          asOf: z.coerce.date(),
        })
        .optional(),
      availability: z.enum(availabilityStates),
      /** Estimated wait for "por-encargo" / "preventa", e.g. "20 a 30 días" or "llega en marzo". */
      leadTime: z.string().max(60).optional(),
      /** Small highlight shown on the card, e.g. "Nuevo" or "Últimas unidades" (must be true). */
      badge: z.string().max(24).optional(),
      condition: z.enum(['nuevo', 'usado']).optional(),
      variants: z
        .array(z.object({ name: z.string(), options: z.array(z.string()).min(1) }))
        .default([]),
      images: z
        .array(z.object({ src: image(), alt: z.string().min(3), credit: z.string().optional() }))
        .min(1),
      fulfillment: z.string().optional(),
      purchase: z
        .object({
          mercadoPagoUrl: allowlistedUrl(MERCADO_PAGO_HOSTS, 'mercadoPagoUrl').optional(),
          mercadoLibreUrl: allowlistedUrl(MERCADO_LIBRE_HOSTS, 'mercadoLibreUrl').optional(),
          /** Show a "consultar" action pointing to /contacto/. */
          inquiry: z.boolean().default(true),
        })
        .default({ inquiry: true }),
      /** Evidence (invoice, license) that justifies an "official"/"licensed" wording. */
      licensingEvidence: z.string().optional(),
      credits: z.array(creditSchema).default([]),
      featured: z.boolean().default(false),
      order: z.number().int().default(100),
      ...publishFlags,
      seo: seoSchema,
    })
    .superRefine((p, ctx) => {
      if (
        !p.licensingEvidence &&
        (UNVERIFIED_CLAIM.test(p.title) || UNVERIFIED_CLAIM.test(p.summary))
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['title'],
          message: '"oficial"/"licenciado" claims require licensingEvidence',
        });
      }
    });
