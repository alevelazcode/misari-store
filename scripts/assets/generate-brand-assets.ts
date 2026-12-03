#!/usr/bin/env node
/**
 * Generates the placeholder social card and touch icon from vector art.
 * Typographic only (no photos). Replace public/og-default.png with an
 * owner-approved image when available (see docs/content-migration.md).
 */
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="a" cx="85%" cy="15%" r="70%"><stop offset="0" stop-color="#e6d9f5"/><stop offset="1" stop-color="#fff9fc" stop-opacity="0"/></radialGradient>
    <radialGradient id="b" cx="10%" cy="95%" r="60%"><stop offset="0" stop-color="#f6d6e8"/><stop offset="1" stop-color="#fff9fc" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="630" fill="#fff9fc"/><rect width="1200" height="630" fill="url(#a)"/><rect width="1200" height="630" fill="url(#b)"/>
  <g fill="#6b3fa0" fill-opacity=".45"><circle cx="140" cy="110" r="3"/><circle cx="300" cy="70" r="2"/><circle cx="1010" cy="520" r="3"/><circle cx="880" cy="90" r="2"/></g>
  <path d="M140 110L300 70" stroke="#6b3fa0" stroke-opacity=".3" stroke-dasharray="3 6"/>
  <path d="M990 150a110 110 0 1 0 60 150 90 90 0 1 1-60-150z" fill="#996515" fill-opacity=".35"/>
  <text x="110" y="330" font-family="Georgia, 'Times New Roman', serif" font-size="128" fill="#241b2f">Misari <tspan font-style="italic" fill="#b83270">Gami</tspan></text>
  <text x="114" y="410" font-family="Helvetica, Arial, sans-serif" font-size="34" letter-spacing="6" fill="#655c70">COSPLAY · VIDEOS · LETRAS · TIENDA</text>
  <path d="M114 470h120M266 470h120" stroke="#b83270" stroke-opacity=".5"/><path d="M250 462l2.5 6 6 2-6 2-2.5 6-2.5-6-6-2 6-2z" fill="#b83270"/>
</svg>`;

const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><rect width="180" height="180" fill="#fff9fc"/><g transform="translate(22 22) scale(4.2)"><path d="M21 5.5A11 11 0 1 0 26.5 20 9 9 0 1 1 21 5.5z" fill="#6b3fa0"/><path d="M24 6l.9 2.4 2.4.9-2.4.9L24 12.6l-.9-2.4-2.4-.9 2.4-.9z" fill="#b83270"/></g></svg>`;

await writeFile(
  'public/og-default.png',
  await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toBuffer(),
);
await writeFile(
  'public/apple-touch-icon.png',
  await sharp(Buffer.from(icon)).resize(180, 180).png().toBuffer(),
);
await writeFile(
  'public/icon-512.png',
  await sharp(Buffer.from(icon)).resize(512, 512).png().toBuffer(),
);
console.log('brand assets written');
