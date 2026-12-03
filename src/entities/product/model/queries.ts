import { getCollection, type CollectionEntry } from 'astro:content';
import { isVisible } from '@/shared/lib/content/runtime.ts';
import { availabilityRank, type ShopSegmentId } from './availability.ts';

export type Product = CollectionEntry<'products'>;

/** Buyable first (disponible → preventa → por encargo), sold out last; then featured, order, title. */
export async function getVisibleProducts(): Promise<Product[]> {
  const items = await getCollection('products', ({ data }) => isVisible(data));
  return items.sort(
    (a, b) =>
      availabilityRank[a.data.availability] - availabilityRank[b.data.availability] ||
      Number(b.data.featured) - Number(a.data.featured) ||
      a.data.order - b.data.order ||
      a.data.title.localeCompare(b.data.title, 'es'),
  );
}

export function productsInSegment(products: Product[], segment: ShopSegmentId): Product[] {
  return segment === 'todo' ? products : products.filter((p) => p.data.availability === segment);
}
