/**
 * Spreadsheet → product Markdown, pure and unit-tested.
 * CSV columns (Spanish headers, first row): see docs/productos-plantilla.csv.
 */
import { toFrontmatter } from '../lib/wp-transform.ts';
import {
  MERCADO_LIBRE_HOSTS,
  MERCADO_PAGO_HOSTS,
  safeExternalHref,
} from '../../src/shared/lib/url/safe-url.ts';

/** RFC 4180-ish CSV parser (quotes, escaped quotes, commas/newlines in quotes, ; or , delimiter). */
export function parseCsv(text: string): Record<string, string>[] {
  const src = text.replace(/^\uFEFF/, '');
  const firstLine = src.split(/\r?\n/, 1)[0] ?? '';
  const delimiter =
    (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i]!;
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [header, ...data] = rows.filter((r) => r.some((c) => c.trim()));
  if (!header) return [];
  const keys = header.map((h) => h.trim().toLowerCase());
  return data.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])));
}

const CATEGORY: Record<string, string> = {
  pokemon: 'pokemon',
  pokémon: 'pokemon',
  'pokemon importado': 'pokemon',
  'pokémon importado': 'pokemon',
  maquillaje: 'maquillaje',
  cosplay: 'cosplay',
  accesorios: 'cosplay',
  pelucas: 'pelucas',
  peluca: 'pelucas',
  prints: 'prints',
  print: 'prints',
};
const AVAILABILITY: Record<string, string> = {
  disponible: 'disponible',
  stock: 'disponible',
  'en stock': 'disponible',
  preventa: 'preventa',
  'pre-venta': 'preventa',
  'por encargo': 'por-encargo',
  'por-encargo': 'por-encargo',
  encargo: 'por-encargo',
  agotado: 'agotado',
  'sin stock': 'agotado',
};
const truthy = (v: string | undefined) => /^(si|sí|s|x|true|1|yes)$/i.test((v ?? '').trim());

export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

/** "25.000", "25000", "$ 25.000,50" → 25000 / 25000.5 (es-AR formats). */
export function parsePrice(raw: string): number | undefined {
  const cleaned = raw.replace(/[^\d.,]/g, '');
  if (!cleaned) return undefined;
  const normalized = /,\d{1,2}$/.test(cleaned)
    ? cleaned.replace(/\./g, '').replace(',', '.')
    : cleaned.replace(/[.,]/g, '');
  const n = Number(normalized);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export type RowResult = {
  slug: string;
  markdown: string;
  imageSource?: string | undefined;
  errors: string[];
};

export function rowToProduct(row: Record<string, string>, line: number, asOf: string): RowResult {
  const errors: string[] = [];
  const title = row.titulo ?? '';
  const slug = slugify(row.slug || title);
  if (!title) errors.push(`fila ${line}: falta "titulo"`);
  const category = CATEGORY[(row.categoria ?? '').toLowerCase()];
  if (!category)
    errors.push(
      `fila ${line}: categoría "${row.categoria}" no reconocida (pokemon, maquillaje, cosplay, pelucas, prints)`,
    );
  const availability = AVAILABILITY[(row.disponibilidad ?? '').toLowerCase()];
  if (!availability)
    errors.push(
      `fila ${line}: disponibilidad "${row.disponibilidad}" no reconocida (disponible, preventa, por encargo, agotado)`,
    );
  const amount = row.precio ? parsePrice(row.precio) : undefined;
  if (row.precio && amount === undefined)
    errors.push(`fila ${line}: precio "${row.precio}" inválido`);
  const image = row.imagen;
  if (!image) errors.push(`fila ${line}: falta "imagen" (ruta a una foto propia)`);
  if (image && !row.alt_imagen)
    errors.push(`fila ${line}: falta "alt_imagen" (descripción de la foto)`);
  if (row.mercado_pago && !safeExternalHref(row.mercado_pago, MERCADO_PAGO_HOSTS)) {
    errors.push(
      `fila ${line}: "mercado_pago" debe ser un link https de Mercado Pago (mpago.la, mpago.ar, mercadopago.com…)`,
    );
  }
  if (row.mercado_libre && !safeExternalHref(row.mercado_libre, MERCADO_LIBRE_HOSTS)) {
    errors.push(`fila ${line}: "mercado_libre" debe ser un link https de Mercado Libre`);
  }
  const summary = row.resumen || title;

  const ext = image
    ? (image.match(/\.(jpe?g|png|webp|avif)$/i)?.[0] ?? '.jpg').toLowerCase()
    : '.jpg';
  const fm: Record<string, unknown> = {
    title,
    category,
    summary: summary.slice(0, 240),
    availability,
    leadTime: row.tiempo_estimado || undefined,
    badge: row.etiqueta || undefined,
    featured: truthy(row.destacado),
  };
  let yaml = toFrontmatter(fm).replace(/\n---$/, '');
  if (amount !== undefined) {
    yaml += `\nprice:\n  amount: ${amount}\n  from: ${truthy(row.precio_desde)}\n  asOf: ${JSON.stringify(asOf)}`;
  }
  yaml += `\nimages:\n  - src: ${JSON.stringify(`./img/${slug}${ext}`)}\n    alt: ${JSON.stringify(row.alt_imagen ?? '')}`;
  const purchase = [
    row.mercado_pago ? `  mercadoPagoUrl: ${JSON.stringify(row.mercado_pago)}` : '',
    row.mercado_libre ? `  mercadoLibreUrl: ${JSON.stringify(row.mercado_libre)}` : '',
    `  inquiry: ${row.consultar ? truthy(row.consultar) : true}`,
  ].filter(Boolean);
  yaml += `\npurchase:\n${purchase.join('\n')}\n---`;
  const body = (row.descripcion || summary).trim();
  return { slug, markdown: `${yaml}\n\n${body}\n`, imageSource: image, errors };
}
