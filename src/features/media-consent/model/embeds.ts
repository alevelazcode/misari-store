/**
 * Builds third-party player URLs. Only called after explicit visitor
 * activation, from validated IDs. Pure; unit-tested.
 */
export type EmbedProvider = 'youtube' | 'tiktok' | 'instagram';

export function youTubeEmbedUrl(id: string): string {
  if (!/^[\w-]{11}$/.test(id)) throw new Error('invalid YouTube id');
  // Privacy-enhanced domain. autoplay=1 only applies after the visitor clicked "play".
  const params = new URLSearchParams({
    autoplay: '1',
    rel: '0',
    playsinline: '1',
    modestbranding: '1',
  });
  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`;
}

export function tikTokEmbedUrl(id: string): string {
  if (!/^\d{8,25}$/.test(id)) throw new Error('invalid TikTok id');
  const params = new URLSearchParams({
    autoplay: '1',
    rel: '0',
    music_info: '1',
    description: '1',
  });
  return `https://www.tiktok.com/player/v1/${id}?${params.toString()}`;
}

export const providerNotice: Record<EmbedProvider, string> = {
  youtube:
    'Al reproducir se carga el reproductor de YouTube en modo de privacidad mejorada (youtube-nocookie.com).',
  tiktok: 'Al reproducir se carga el reproductor de TikTok, que puede usar cookies.',
  instagram: 'Al mostrar la publicación se carga contenido de Instagram, que puede usar cookies.',
};
