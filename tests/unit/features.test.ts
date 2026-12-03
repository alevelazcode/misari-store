import { describe, expect, it } from 'vitest';
import { buildPurchaseActions } from '@/features/purchase-actions/model/actions.ts';
import {
  interpretResponse,
  resolveContactProvider,
} from '@/features/contact-form/model/provider.ts';
import { validateContact } from '@/features/contact-form/model/validation.ts';
import { tikTokEmbedUrl, youTubeEmbedUrl } from '@/features/media-consent/model/embeds.ts';
import {
  countLabel,
  facetOptions,
  matchesSelection,
} from '@/features/collection-filter/model/filter.ts';
import { buildCspDirectives } from '@/shared/lib/security/csp.ts';
import { isPublic } from '@/shared/lib/content/visibility.ts';
import { byDateDesc, paginate } from '@/shared/lib/content/sort.ts';
import { relatedItems } from '@/entities/article/model/related.ts';
import { formatCalendarDate, formatPrice, readingMinutes } from '@/shared/lib/format/format.ts';

describe('buildPurchaseActions', () => {
  const full = {
    mercadoPagoUrl: 'https://mpago.la/a',
    mercadoLibreUrl: 'https://articulo.mercadolibre.com.ar/MLA-1',
    inquiry: true,
  };

  it('renders only available actions in a stable order', () => {
    expect(buildPurchaseActions(full, 'disponible', 'Peluche').map((a) => a.kind)).toEqual([
      'mercadopago',
      'mercadolibre',
      'inquiry',
    ]);
    expect(buildPurchaseActions({ inquiry: false }, 'disponible', 'X')).toEqual([]);
  });

  it('never exposes payment links for sold-out items', () => {
    const actions = buildPurchaseActions(full, 'agotado', 'Print');
    expect(actions.map((a) => a.kind)).toEqual(['inquiry']);
    expect(actions[0]?.label).toBe('Consultar reposición');
  });

  it('drops unsafe links defensively even if they bypass the schema', () => {
    const actions = buildPurchaseActions(
      { mercadoPagoUrl: 'javascript:alert(1)', inquiry: false },
      'disponible',
      'x',
    );
    expect(actions).toEqual([]);
  });

  it('encodes the product in the inquiry URL', () => {
    const [inquiry] = buildPurchaseActions({ inquiry: true }, 'por-encargo', 'Peluca & co');
    expect(inquiry?.href).toBe('/contacto/?motivo=tienda&producto=Peluca+%26+co');
  });
});

describe('contact form', () => {
  const valid = {
    name: 'Ana',
    email: 'ana@example.com',
    inquiry: 'general',
    message: 'Hola, ¿cómo estás?',
    consent: true,
  };

  it('accepts a valid submission', () => {
    expect(validateContact(valid)).toEqual({});
  });

  it('reports each invalid field in Spanish', () => {
    const errors = validateContact({
      name: ' ',
      email: 'x@',
      inquiry: 'spam',
      message: 'hola',
      consent: false,
    });
    expect(Object.keys(errors).sort()).toEqual(['consent', 'email', 'inquiry', 'message', 'name']);
    expect(errors.email).toMatch(/formato/);
  });

  it('resolves providers from configuration', () => {
    expect(resolveContactProvider({ provider: 'none' }).configured).toBe(false);
    expect(resolveContactProvider({ provider: 'formspree' }).configured).toBe(false);
    expect(
      resolveContactProvider({ provider: 'formspree', formspreeFormId: 'bad id!' }).configured,
    ).toBe(false);
    const fs = resolveContactProvider({ provider: 'formspree', formspreeFormId: 'xyzabcd1' });
    expect(fs.formAttributes.action).toBe('https://formspree.io/f/xyzabcd1');
    expect(fs.honeypotName).toBe('_gotcha');
    const nl = resolveContactProvider({ provider: 'netlify' });
    expect(nl.hiddenFields['form-name']).toBe('contacto');
    expect(nl.encoding).toBe('urlencoded');
  });

  it('normalises provider responses without ever faking success', () => {
    expect(interpretResponse('formspree', 200, {})).toEqual({ status: 'success' });
    expect(interpretResponse('formspree', 429, {})).toEqual({ status: 'quota' });
    expect(
      interpretResponse('formspree', 422, { errors: [{ message: 'email inválido' }] }),
    ).toEqual({
      status: 'invalid',
      message: 'email inválido',
    });
    expect(interpretResponse('netlify', 500, null).status).toBe('error');
    expect(interpretResponse('formspree', 302, null).status).toBe('error');
  });
});

describe('embeds', () => {
  it('builds privacy-enhanced YouTube URLs from validated IDs only', () => {
    expect(youTubeEmbedUrl('pUDDyxTKesQ')).toMatch(
      /^https:\/\/www\.youtube-nocookie\.com\/embed\/pUDDyxTKesQ\?/,
    );
    expect(() => youTubeEmbedUrl('"><script>')).toThrow();
  });

  it('builds TikTok Embed Player URLs', () => {
    expect(tikTokEmbedUrl('7312345678901234567')).toMatch(
      /^https:\/\/www\.tiktok\.com\/player\/v1\/7312345678901234567\?/,
    );
    expect(() => tikTokEmbedUrl('abc')).toThrow();
  });
});

describe('collection filter', () => {
  it('matches selections and ignores empty facets', () => {
    expect(matchesSelection({ type: 'cosplay', year: '2025' }, { type: 'cosplay', year: '' })).toBe(
      true,
    );
    expect(matchesSelection({ type: 'maquillaje' }, { type: 'cosplay' })).toBe(false);
  });

  it('labels counts and sorts options', () => {
    expect(countLabel(1, 'proyecto', 'proyectos')).toBe('1 proyecto');
    expect(countLabel(0, 'proyecto', 'proyectos')).toMatch(/No hay proyectos/);
    expect(facetOptions(['2023', undefined, '2025', '2023'], 'desc')).toEqual(['2025', '2023']);
  });
});

describe('CSP directives', () => {
  it('only grants Formspree when it is the configured provider', () => {
    expect(buildCspDirectives({ contactProvider: 'none' }).join(';')).not.toContain('formspree');
    const fs = buildCspDirectives({ contactProvider: 'formspree' });
    expect(fs).toContain("form-action 'self' https://formspree.io");
    expect(fs).toContain("object-src 'none'");
  });
});

describe('content helpers', () => {
  it('hides drafts always and fixtures unless enabled', () => {
    expect(isPublic({ draft: true }, true)).toBe(false);
    expect(isPublic({ fixture: true }, false)).toBe(false);
    expect(isPublic({ fixture: true }, true)).toBe(true);
    expect(isPublic({}, false)).toBe(true);
  });

  it('sorts by date desc with a deterministic tiebreak and paginates', () => {
    const items = [
      { id: 'b', d: new Date('2020-01-01') },
      { id: 'a', d: new Date('2020-01-01') },
      { id: 'c', d: new Date('2021-01-01') },
    ];
    expect(
      items
        .sort(
          byDateDesc(
            (i) => i.d,
            (i) => i.id,
          ),
        )
        .map((i) => i.id),
    ).toEqual(['c', 'a', 'b']);
    const pages = paginate(
      Array.from({ length: 25 }, (_, i) => i),
      12,
    );
    expect(pages.map((p) => p.items.length)).toEqual([12, 12, 1]);
    expect(paginate([], 12)).toHaveLength(1);
  });

  it('ranks related posts by shared taxonomy', () => {
    const d = new Date('2020-01-01');
    const all = [
      { id: 'a', categories: ['poemas'], tags: ['amor'], publishedAt: d },
      { id: 'b', categories: ['poemas'], tags: [], publishedAt: d },
      { id: 'c', categories: [], tags: ['amor'], publishedAt: d },
      { id: 'd', categories: ['otra'], tags: [], publishedAt: d },
    ];
    expect(relatedItems(all[0]!, all).map((p) => p.id)).toEqual(['b', 'c']);
  });
});

describe('formatting', () => {
  it('formats ARS prices for es-AR', () => {
    expect(formatPrice(25000).replace(/\s/g, ' ')).toBe('$ 25.000');
    expect(formatPrice(8500.5).replace(/\s/g, ' ')).toBe('$ 8.500,50');
  });

  it('keeps date-only values on their calendar day', () => {
    expect(formatCalendarDate(new Date('2026-12-01'))).toBe('1 de diciembre de 2026');
  });

  it('estimates reading time', () => {
    expect(readingMinutes('palabra '.repeat(450))).toBe(2);
    expect(readingMinutes('')).toBe(1);
  });
});
