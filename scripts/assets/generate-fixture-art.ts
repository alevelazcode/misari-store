#!/usr/bin/env node
/**
 * Generates clearly-labelled placeholder illustrations for development
 * fixtures (never real products or photos). Output: src/assets/fixtures/*.webp
 */
import sharp from 'sharp';

const items: Record<string, { bg: [string, string]; shape: string }> = {
  plush: {
    bg: ['#fff3d1', '#ffe4ef'],
    shape:
      '<circle cx="600" cy="640" r="250" fill="#fff" stroke="#e8c9a0" stroke-width="8"/><path d="M400 470l-40-170 150 110zM800 470l40-170-150 110z" fill="#fff" stroke="#e8c9a0" stroke-width="8"/><path d="M520 640q20-24 40 0M640 640q20-24 40 0" stroke="#231a2e" stroke-width="12" fill="none" stroke-linecap="round"/><ellipse cx="480" cy="700" rx="34" ry="20" fill="#ffb3d1"/><ellipse cx="720" cy="700" rx="34" ry="20" fill="#ffb3d1"/>',
  },
  keychain: {
    bg: ['#e1efff', '#efe6ff'],
    shape:
      '<circle cx="600" cy="330" r="60" fill="none" stroke="#8b7a9c" stroke-width="14"/><rect x="430" y="420" width="340" height="420" rx="80" fill="#fff" stroke="#c9b6ea" stroke-width="8"/><path d="M600 520l34 80 86 10-64 58 18 86-74-44-74 44 18-86-64-58 86-10z" fill="#f6b3d3"/>',
  },
  palette: {
    bg: ['#ffe4ef', '#efe6ff'],
    shape:
      '<rect x="330" y="430" width="540" height="380" rx="60" fill="#fff" stroke="#e5c2d6" stroke-width="8"/>' +
      ['#f6b3d3', '#d9c6f2', '#b9e3d3', '#ffd9a8', '#a9c9f5', '#f39ac0']
        .map(
          (c, i) =>
            `<circle cx="${430 + (i % 3) * 170}" cy="${540 + Math.floor(i / 3) * 170}" r="58" fill="${c}"/>`,
        )
        .join(''),
  },
  wig: {
    bg: ['#dcf5ec', '#efe6ff'],
    shape:
      '<path d="M360 900c0-380 90-560 240-560s240 180 240 560" fill="#c9b6ea"/><path d="M430 900c0-250 50-390 170-420 120 30 170 170 170 420" fill="#e9d5ff"/><circle cx="600" cy="560" r="120" fill="#fff"/>',
  },
  ears: {
    bg: ['#efe6ff', '#ffe4ef'],
    shape:
      '<path d="M330 760q270-200 540 0" stroke="#231a2e" stroke-width="26" fill="none" stroke-linecap="round"/><path d="M380 700l40-300 170 220z" fill="#fff" stroke="#231a2e" stroke-width="14"/><path d="M820 700l-40-300-170 220z" fill="#fff" stroke="#231a2e" stroke-width="14"/><path d="M425 650l25-180 95 125z" fill="#ffb3d1"/><path d="M775 650l-25-180-95 125z" fill="#ffb3d1"/>',
  },
  figure: {
    bg: ['#e1efff', '#fff3d1'],
    shape:
      '<rect x="380" y="330" width="440" height="560" rx="30" fill="#fff" stroke="#a9c9f5" stroke-width="10"/><rect x="430" y="400" width="340" height="380" rx="20" fill="#e1efff"/><circle cx="600" cy="520" r="70" fill="#fff"/><path d="M520 760q80-180 160 0z" fill="#fff"/>',
  },
  print: {
    bg: ['#ffe4ef', '#e1efff'],
    shape:
      '<rect x="370" y="300" width="460" height="600" rx="16" fill="#fff" stroke="#c9b6ea" stroke-width="10"/><rect x="410" y="340" width="380" height="440" fill="#efe6ff"/><path d="M630 420a90 90 0 1 0 50 140 75 75 0 1 1-50-140z" fill="#c2306f" opacity=".7"/>',
  },
  printsold: {
    bg: ['#eeeaf2', '#f5effd'],
    shape:
      '<rect x="370" y="300" width="460" height="600" rx="16" fill="#fff" stroke="#bdb3c8" stroke-width="10"/><rect x="410" y="340" width="380" height="440" fill="#eeeaf2"/>',
  },
};

for (const [name, { bg, shape }] of Object.entries(items)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient></defs>
  <rect width="1200" height="1200" fill="url(#g)"/>
  <g fill="#7b4bd6" opacity=".35"><circle cx="180" cy="200" r="8"/><circle cx="1010" cy="260" r="6"/><circle cx="960" cy="1000" r="9"/><circle cx="230" cy="980" r="6"/></g>
  ${shape}
  <rect x="420" y="1030" width="360" height="72" rx="36" fill="#231a2e" opacity=".82"/>
  <text x="600" y="1078" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="34" letter-spacing="6" fill="#fff">EJEMPLO</text>
</svg>`;
  await sharp(Buffer.from(svg))
    .webp({ quality: 82 })
    .toFile(`src/assets/fixtures/product-${name}.webp`);
}
console.log('fixture art written');
