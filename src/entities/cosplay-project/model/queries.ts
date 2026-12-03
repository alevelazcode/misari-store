import { getCollection, type CollectionEntry } from 'astro:content';
import { isVisible } from '@/shared/lib/content/runtime.ts';
import { byDateDesc } from '@/shared/lib/content/sort.ts';

export type CosplayProject = CollectionEntry<'cosplayProjects'>;

export async function getVisibleProjects(): Promise<CosplayProject[]> {
  const items = await getCollection('cosplayProjects', ({ data }) => isVisible(data));
  return items.sort(
    byDateDesc(
      (p) => p.data.date,
      (p) => p.id,
    ),
  );
}
