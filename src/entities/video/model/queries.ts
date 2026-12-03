import type { ImageMetadata } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { byDateDesc } from '@/shared/lib/content/sort.ts';

export type Video = CollectionEntry<'videos'>;

const posters = import.meta.glob<{ default: ImageMetadata }>('/src/assets/videos/*.jpg', {
  eager: true,
});

/** Local, owner-authorized poster downloaded by `pnpm sync:youtube`. */
export function posterFor(video: Video): ImageMetadata | undefined {
  return video.data.poster
    ? posters[`/src/assets/videos/${video.data.poster}`]?.default
    : undefined;
}

export async function getVisibleVideos(): Promise<Video[]> {
  const items = await getCollection('videos', ({ data }) => !data.hidden);
  return items.sort(
    byDateDesc(
      (v) => v.data.publishedAt,
      (v) => v.id,
    ),
  );
}

export const youTubeWatchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const youTubeShortUrl = (id: string) => `https://www.youtube.com/shorts/${id}`;
