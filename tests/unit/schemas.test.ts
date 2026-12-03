import { describe, expect, it } from 'vitest';
import { z } from 'astro/zod';
import { blogPostSchema } from '@/entities/article/model/schema.ts';
import { productSchema } from '@/entities/product/model/schema.ts';
import { cosplayProjectSchema } from '@/entities/cosplay-project/model/schema.ts';
import { videoSchema } from '@/entities/video/model/schema.ts';
import { socialLinkSchema } from '@/entities/social/model/schema.ts';

const image = () => z.string();

const baseProduct = {
  title: 'Peluche',
  category: 'pokemon',
  summary: 'Peluche importado.',
  availability: 'disponible',
  images: [{ src: 'a.webp', alt: 'Peluche lavanda' }],
};

describe('productSchema', () => {
  const schema = productSchema(image);

  it('accepts allowlisted purchase links and defaults inquiry', () => {
    const parsed = schema.parse({
      ...baseProduct,
      price: { amount: 1000, asOf: '2026-12-01' },
      purchase: { mercadoPagoUrl: 'https://mpago.la/abc' },
    });
    expect(parsed.purchase.mercadoPagoUrl).toBe('https://mpago.la/abc');
    expect(parsed.purchase.inquiry).toBe(true);
    expect(parsed.price?.currency).toBe('ARS');
    expect(parsed.fixture).toBe(false);
  });

  it('rejects unsafe or non-allowlisted purchase links', () => {
    expect(() =>
      schema.parse({ ...baseProduct, purchase: { mercadoPagoUrl: 'javascript:alert(1)' } }),
    ).toThrow();
    expect(() =>
      schema.parse({ ...baseProduct, purchase: { mercadoLibreUrl: 'https://phish.example/ml' } }),
    ).toThrow();
  });

  it('rejects "oficial"/"licenciado" claims without evidence', () => {
    expect(() => schema.parse({ ...baseProduct, title: 'Peluche oficial' })).toThrow(
      /licensingEvidence/,
    );
    expect(
      schema.parse({ ...baseProduct, title: 'Peluche oficial', licensingEvidence: 'Factura #123' })
        .title,
    ).toBe('Peluche oficial');
  });

  it('requires at least one image with alt text', () => {
    expect(() => schema.parse({ ...baseProduct, images: [] })).toThrow();
    expect(() => schema.parse({ ...baseProduct, images: [{ src: 'a.webp', alt: '' }] })).toThrow();
  });
});

describe('blogPostSchema', () => {
  const schema = blogPostSchema(image);
  const base = { title: 'T', description: 'D', publishedAt: '2021-04-02T15:46:45.000Z' };

  it('defaults to unverified image rights and published state', () => {
    const parsed = schema.parse(base);
    expect(parsed.imageRights).toBe('unverified');
    expect(parsed.draft).toBe(false);
  });

  it('refuses a cover without cleared rights or alt text', () => {
    expect(() => schema.parse({ ...base, cover: 'c.jpg', coverAlt: 'x' })).toThrow(/rights/);
    expect(() => schema.parse({ ...base, cover: 'c.jpg', imageRights: 'owner' })).toThrow(
      /coverAlt/,
    );
    expect(
      schema.parse({ ...base, cover: 'c.jpg', coverAlt: 'Retrato', imageRights: 'owner' }).cover,
    ).toBe('c.jpg');
  });

  it('rejects updatedAt before publishedAt', () => {
    expect(() => schema.parse({ ...base, updatedAt: '2020-01-01' })).toThrow(/updatedAt/);
  });
});

describe('cosplayProjectSchema', () => {
  it('requires cover alt text and a known type', () => {
    const schema = cosplayProjectSchema(image);
    const project = {
      title: 'P',
      type: 'cosplay',
      date: '2025-01-01',
      summary: 'S',
      cover: { src: 'a', alt: 'Retrato' },
    };
    expect(schema.parse(project).gallery).toEqual([]);
    expect(() => schema.parse({ ...project, type: 'otro' })).toThrow();
    expect(() => schema.parse({ ...project, cover: { src: 'a', alt: '' } })).toThrow();
  });
});

describe('videoSchema & socialLinkSchema', () => {
  it('validates YouTube IDs', () => {
    expect(
      videoSchema.parse({
        platform: 'youtube',
        id: 'pUDDyxTKesQ',
        title: 'x',
        publishedAt: '2024-01-01',
      }).format,
    ).toBe('landscape');
    expect(() =>
      videoSchema.parse({ platform: 'youtube', id: 'bad', title: 'x', publishedAt: '2024-01-01' }),
    ).toThrow();
  });

  it('only accepts known social hosts', () => {
    const base = { platform: 'instagram', label: 'Instagram', status: 'verified', source: 'brief' };
    expect(
      socialLinkSchema.parse({ ...base, url: 'https://www.instagram.com/misari_gami/' }).url,
    ).toContain('instagram');
    expect(() =>
      socialLinkSchema.parse({ ...base, url: 'https://instagram.evil.com/x' }),
    ).toThrow();
  });
});
