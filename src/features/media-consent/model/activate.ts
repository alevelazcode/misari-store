/**
 * Browser-side activation for MediaFacade. Replaces the poster with the
 * provider player only after a click/keypress, exactly once, and moves
 * focus into the player. Failures leave the direct link usable.
 */
const INSTAGRAM_SCRIPT = 'https://www.instagram.com/embed.js';

type InstagramWindow = Window & { instgrm?: { Embeds: { process: () => void } } };

function loadInstagramScript(): Promise<void> {
  const w = window as InstagramWindow;
  if (w.instgrm) return Promise.resolve();
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${INSTAGRAM_SCRIPT}"]`);
  return new Promise((resolve, reject) => {
    const script = existing ?? document.createElement('script');
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener('error', () => reject(new Error('instagram embed failed')), {
      once: true,
    });
    if (!existing) {
      script.src = INSTAGRAM_SCRIPT;
      script.async = true;
      document.body.append(script);
    }
  });
}

export function activateFacade(button: HTMLButtonElement): void {
  const stage = button.closest<HTMLElement>('.stage');
  if (!stage || stage.dataset.activated) return;
  stage.dataset.activated = 'true';
  const title = stage.dataset.title ?? 'Contenido incrustado';

  if (stage.dataset.provider === 'instagram' && stage.dataset.permalink) {
    const host = document.createElement('div');
    host.className = 'absolute inset-0 overflow-auto bg-white';
    const quote = document.createElement('blockquote');
    quote.className = 'instagram-media';
    quote.dataset.instgrmPermalink = stage.dataset.permalink;
    quote.dataset.instgrmVersion = '14';
    const link = document.createElement('a');
    link.href = stage.dataset.permalink;
    link.textContent = title;
    quote.append(link);
    host.append(quote);
    stage.replaceChildren(host);
    loadInstagramScript()
      .then(() => (window as InstagramWindow).instgrm?.Embeds.process())
      .catch(() => {
        host.textContent = 'No se pudo cargar Instagram. Usa el enlace directo.';
      });
    host.tabIndex = -1;
    host.focus();
    return;
  }

  const src = stage.dataset.embedSrc;
  if (!src) return;
  const iframe = document.createElement('iframe');
  iframe.src = src;
  iframe.title = title;
  iframe.loading = 'eager';
  iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.allowFullscreen = true;
  iframe.className = 'absolute inset-0 size-full border-0';
  stage.replaceChildren(iframe);
  iframe.focus();
}
