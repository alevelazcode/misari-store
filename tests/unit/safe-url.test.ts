import { describe, expect, it } from 'vitest';
import {
  MERCADO_LIBRE_HOSTS,
  MERCADO_PAGO_HOSTS,
  instagramPermalink,
  parseHttpsUrl,
  safeExternalHref,
  tikTokVideoId,
  youTubeVideoId,
} from '@/shared/lib/url/safe-url.ts';

describe('parseHttpsUrl', () => {
  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox',
    'http://mpago.la/abc',
    '//mpago.la/abc',
    'https://user:pass@mpago.la/abc',
    'https://mpago.la/a\nb',
    ' javascript:alert(1)',
    '',
  ])('rejects %j', (value) => {
    expect(parseHttpsUrl(value)).toBeNull();
  });

  it('accepts plain https URLs', () => {
    expect(parseHttpsUrl('https://mpago.la/2abcXYZ')?.href).toBe('https://mpago.la/2abcXYZ');
  });
});

describe('commerce allowlists', () => {
  it.each([
    'https://mpago.la/1AbCdEf',
    'https://mpago.ar/1AbCdEf',
    'https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=123',
    'https://link.mercadopago.com.ar/tienda',
  ])('accepts Mercado Pago link %s', (url) => {
    expect(safeExternalHref(url, MERCADO_PAGO_HOSTS)).toBe(new URL(url).href);
  });

  it.each([
    'https://mpago.la.evil.com/x',
    'https://evilmercadopago.com/x',
    'https://mercadopago.com.ar.evil.io/x',
    'https://mercadolibre.com.ar/x',
  ])('rejects lookalike Mercado Pago host %s', (url) => {
    expect(safeExternalHref(url, MERCADO_PAGO_HOSTS)).toBeNull();
  });

  it('accepts Mercado Libre listings and rejects lookalikes', () => {
    expect(
      safeExternalHref('https://articulo.mercadolibre.com.ar/MLA-123-x', MERCADO_LIBRE_HOSTS),
    ).not.toBeNull();
    expect(
      safeExternalHref('https://www.mercadolivre.com.br/p/x', MERCADO_LIBRE_HOSTS),
    ).not.toBeNull();
    expect(
      safeExternalHref('https://mercadolibre.com.ar.phish.net/x', MERCADO_LIBRE_HOSTS),
    ).toBeNull();
    expect(safeExternalHref('https://mpago.la/x', MERCADO_LIBRE_HOSTS)).toBeNull();
  });
});

describe('social URL parsers', () => {
  it('extracts YouTube IDs from common shapes', () => {
    expect(youTubeVideoId('pUDDyxTKesQ')).toBe('pUDDyxTKesQ');
    expect(youTubeVideoId('https://www.youtube.com/watch?v=pUDDyxTKesQ')).toBe('pUDDyxTKesQ');
    expect(youTubeVideoId('https://youtu.be/pUDDyxTKesQ')).toBe('pUDDyxTKesQ');
    expect(youTubeVideoId('https://www.youtube.com/shorts/pUDDyxTKesQ')).toBe('pUDDyxTKesQ');
    expect(youTubeVideoId('https://evil.com/watch?v=pUDDyxTKesQ')).toBeNull();
  });

  it('extracts TikTok IDs only from video URLs', () => {
    expect(tikTokVideoId('https://www.tiktok.com/@misari_gami/video/7312345678901234567')).toBe(
      '7312345678901234567',
    );
    expect(tikTokVideoId('https://www.tiktok.com/@misari_gami')).toBeNull();
    expect(tikTokVideoId('https://tiktok.com.evil/@a/video/7312345678901234567')).toBeNull();
  });

  it('canonicalises Instagram permalinks', () => {
    expect(instagramPermalink('https://instagram.com/p/AbC_12-x/?igsh=1')).toBe(
      'https://www.instagram.com/p/AbC_12-x/',
    );
    expect(instagramPermalink('https://www.instagram.com/reel/AbC12xyz/')).toBe(
      'https://www.instagram.com/reel/AbC12xyz/',
    );
    expect(instagramPermalink('https://www.instagram.com/misari_gami/')).toBeNull();
  });
});
