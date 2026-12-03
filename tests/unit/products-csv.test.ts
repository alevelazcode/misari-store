import { describe, expect, it } from 'vitest';
import { parseCsv, parsePrice, rowToProduct, slugify } from '../../scripts/products/csv.ts';

describe('parseCsv', () => {
  it('handles quotes, commas, newlines and semicolon exports', () => {
    expect(parseCsv('a,b\n"x, y","say ""hi"""\n')).toEqual([{ a: 'x, y', b: 'say "hi"' }]);
    expect(parseCsv('﻿a;b\r\n1;"dos\nlíneas"\r\n')).toEqual([{ a: '1', b: 'dos\nlíneas' }]);
    expect(parseCsv('a,b\n\n,\n')).toEqual([]);
  });
});

describe('parsePrice / slugify', () => {
  it('reads es-AR price formats', () => {
    expect(parsePrice('25.000')).toBe(25000);
    expect(parsePrice('$ 25.000,50')).toBe(25000.5);
    expect(parsePrice('18900')).toBe(18900);
    expect(parsePrice('gratis')).toBeUndefined();
  });

  it('creates ascii slugs', () => {
    expect(slugify('Peluca Lila — Edición Ñandú!')).toBe('peluca-lila-edicion-nandu');
  });
});

describe('rowToProduct', () => {
  const base = {
    titulo: 'Peluca lila',
    categoria: 'Pelucas',
    disponibilidad: 'Por encargo',
    precio: '42.000',
    precio_desde: 'si',
    tiempo_estimado: '20 a 30 días',
    imagen: 'fotos/peluca.jpg',
    alt_imagen: 'Peluca lila',
    mercado_pago: 'https://mpago.la/abc',
  };

  it('maps a spreadsheet row to product frontmatter', () => {
    const r = rowToProduct(base, 2, '2026-12-02');
    expect(r.errors).toEqual([]);
    expect(r.slug).toBe('peluca-lila');
    expect(r.markdown).toContain('category: "pelucas"');
    expect(r.markdown).toContain('availability: "por-encargo"');
    expect(r.markdown).toContain('amount: 42000');
    expect(r.markdown).toContain('from: true');
    expect(r.markdown).toContain('src: "./img/peluca-lila.jpg"');
    expect(r.markdown).toContain('mercadoPagoUrl: "https://mpago.la/abc"');
  });

  it('reports row-numbered errors in Spanish', () => {
    const r = rowToProduct(
      { ...base, categoria: 'ropa', disponibilidad: 'quizás', alt_imagen: '' },
      5,
      '2026-12-02',
    );
    expect(r.errors.join(' ')).toMatch(/fila 5: categoría/);
    expect(r.errors.join(' ')).toMatch(/fila 5: disponibilidad/);
    expect(r.errors.join(' ')).toMatch(/alt_imagen/);
    expect(
      rowToProduct({ ...base, mercado_pago: 'javascript:alert(1)' }, 3, '2026-12-02').errors.join(
        ' ',
      ),
    ).toMatch(/fila 3: "mercado_pago"/);
  });
});
