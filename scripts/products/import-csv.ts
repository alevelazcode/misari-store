#!/usr/bin/env node
/**
 * Imports products from a spreadsheet exported as CSV.
 *
 *   pnpm products:import productos.csv [--dry-run]
 *
 * - One Markdown file per row in src/content/products/<slug>.md
 * - Photos are copied to src/content/products/img/<slug>.<ext> (must be owner photos)
 * - Price date (asOf) = today. Existing files with the same slug are overwritten.
 * - Validation runs again on `pnpm build` (allowlisted payment links, alt text, claims).
 */
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { rowToProduct, parseCsv } from './csv.ts';
import { RESERVED_SHOP_SLUGS } from '../../src/entities/product/model/availability.ts';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { 'dry-run': { type: 'boolean', default: false } },
});
const file = positionals[0];
if (!file) {
  console.error(
    'uso: pnpm products:import productos.csv [--dry-run]   (plantilla: docs/productos-plantilla.csv)',
  );
  process.exit(1);
}

const rows = parseCsv(await readFile(file, 'utf8'));
// Local calendar date (sv-SE formats as YYYY-MM-DD).
const asOf = new Date().toLocaleDateString('sv-SE');
const results = rows.map((row, i) => rowToProduct(row, i + 2, asOf));
const errors = results.flatMap((r) => r.errors);
const seen = new Set<string>();
for (const r of results) {
  if (RESERVED_SHOP_SLUGS.includes(r.slug)) errors.push(`slug reservado: "${r.slug}"`);
  if (seen.has(r.slug)) errors.push(`slug duplicado: "${r.slug}"`);
  seen.add(r.slug);
  if (r.imageSource && !existsSync(r.imageSource))
    errors.push(`no existe la imagen ${r.imageSource} (${r.slug})`);
}
if (errors.length) {
  for (const e of errors) console.error(`✗ ${e}`);
  process.exit(1);
}
if (values['dry-run']) {
  console.log(`OK: ${results.length} productos válidos (no se escribió nada)`);
  process.exit(0);
}
await mkdir('src/content/products/img', { recursive: true });
for (const r of results) {
  const ext = /\.(jpe?g|png|webp|avif)$/i.exec(r.imageSource ?? '')?.[0]?.toLowerCase() ?? '.jpg';
  await copyFile(r.imageSource!, `src/content/products/img/${r.slug}${ext}`);
  await writeFile(`src/content/products/${r.slug}.md`, r.markdown);
}
console.log(`✓ ${results.length} productos importados. Revisa con: pnpm dev → /tienda/`);
