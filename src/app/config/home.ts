/**
 * Hero imagery: the owner's own YouTube thumbnails (downloaded by
 * `pnpm sync:youtube`). Alt text was drafted from the visible frame and the
 * video title — `altNeedsReview` stays true until the owner confirms it.
 */
export const heroVideos = [
  {
    id: 'jwdZUnn5svc',
    alt: 'Misari Gami vestida de ángel con alas blancas, sentada en un trono de tela blanca',
    altNeedsReview: true,
  },
  {
    id: '7_k74_Cr0dU',
    alt: 'Misari Gami con cosplay navideño de Hatsune Miku, coletas turquesa y vestido rojo',
    altNeedsReview: true,
  },
  {
    id: 'DNIJwpYLreU',
    alt: 'Misari Gami caracterizada como guerrera vikinga, con pieles y un hacha',
    altNeedsReview: true,
  },
] as const;
