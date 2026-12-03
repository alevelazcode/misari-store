#!/usr/bin/env node
/**
 * Content & link audit.
 *
 *   node scripts/audit-content.ts            → checks the built site in dist/ (run after build)
 *   node scripts/audit-content.ts --release  → additionally fails on unresolved production
 *                                              placeholders (fixtures, unreviewed legal text,
 *                                              missing contact channel, unreviewed alt text…)
 *
 * Exit code 1 when any error is found. Warnings never fail the run.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parseArgs } from 'node:util';

const { values: args } = parseArgs({ options: { release: { type: 'boolean', default: false } } });
if (existsSync('.env')) process.loadEnvFile('.env');

const errors: string[] = [];
const warnings: string[] = [];

function walk(dir: string, filter: (f: string) => boolean): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full, filter) : filter(full) ? [full] : [];
  });
}

const frontmatter = (file: string) =>
  /^---\n([\s\S]*?)\n---/.exec(readFileSync(file, 'utf8'))?.[1] ?? '';

// 1. Source content checks -----------------------------------------------------
const blogFiles = walk('src/content/blog', (f) => f.endsWith('.md'));
const ids = new Map<string, string>();
for (const file of [
  ...blogFiles,
  ...walk('src/content/portfolio', (f) => f.endsWith('.md')),
  ...walk('src/content/products', (f) => f.endsWith('.md')),
]) {
  const key = `${file.split('/')[2]}:${file.split('/').at(-1)!.replace(/\.md$/, '').toLowerCase()}`;
  if (ids.has(key)) errors.push(`duplicate slug ${key}: ${ids.get(key)} and ${file}`);
  ids.set(key, file);
}
for (const file of blogFiles) {
  const body = readFileSync(file, 'utf8')
    .replace(/^---[\s\S]*?---/, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  const tag = /<\/?(script|iframe|style|object|embed|img|form|input|[a-z][a-z0-9]*\s+on\w+=)/i.exec(
    body,
  );
  if (tag) errors.push(`raw HTML in ${file}: "${tag[0]}"`);
  if (/\]\((javascript|data|vbscript):/i.test(body)) errors.push(`unsafe link scheme in ${file}`);
}

for (const reserved of ['disponible', 'preventa', 'por-encargo', 'envios']) {
  if (existsSync(`src/content/products/${reserved}.md`))
    errors.push(`product slug "${reserved}" collides with a shop route`);
}

// 2. Built site checks ---------------------------------------------------------
const dist = 'dist';
if (!existsSync(dist)) {
  errors.push('dist/ not found — run `pnpm build` first');
} else {
  const htmlFiles = walk(dist, (f) => f.endsWith('.html'));
  const exists = (urlPath: string) => {
    const clean = decodeURIComponent(urlPath.split(/[?#]/)[0] ?? '');
    const target = join(dist, clean);
    return existsSync(target) && statSync(target).isFile()
      ? true
      : existsSync(join(target, 'index.html')) || existsSync(`${target}.html`);
  };
  let links = 0;
  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8');
    const page = `/${relative(dist, file).replace(/index\.html$/, '')}`;
    const refs = [
      ...[...html.matchAll(/\s(?:href|src)="(\/[^"]*)"/g)].map((m) => m[1]!),
      ...[...html.matchAll(/\ssrcset="([^"]*)"/g)].flatMap((m) =>
        m[1]!.split(',').map((s) => s.trim().split(/\s+/)[0]!),
      ),
    ].filter((r) => r.startsWith('/') && !r.startsWith('//'));
    for (const ref of refs) {
      links += 1;
      if (!exists(ref)) errors.push(`broken internal reference ${ref} on ${page}`);
    }
    if (/lorem ipsum/i.test(html)) errors.push(`lorem ipsum on ${page}`);
    if (/href="javascript:/i.test(html)) errors.push(`javascript: link on ${page}`);
    for (const m of html.matchAll(/<a\s[^>]*target="_blank"[^>]*>/g)) {
      if (
        !/rel="[^"]*noopener[^"]*noreferrer|rel="[^"]*noreferrer[^"]*noopener/.test(m[0]) &&
        !/rel="noopener noreferrer me"/.test(m[0])
      ) {
        errors.push(`target=_blank without rel="noopener noreferrer" on ${page}`);
      }
    }
    if (/http-equiv="refresh"/.test(html)) continue; // generated legacy redirect stub
    if (!/<title>[^<]+<\/title>/.test(html)) errors.push(`missing <title> on ${page}`);
    if (!/<meta name="description" content="[^"]+"/.test(html))
      errors.push(`missing meta description on ${page}`);
  }
  const titles = new Map<string, string[]>();
  for (const file of htmlFiles) {
    if (/http-equiv="refresh"/.test(readFileSync(file, 'utf8'))) continue;
    const t = /<title>([^<]+)<\/title>/.exec(readFileSync(file, 'utf8'))?.[1];
    if (t) titles.set(t, [...(titles.get(t) ?? []), relative(dist, file)]);
  }
  for (const [t, files] of titles)
    if (files.length > 1) warnings.push(`duplicate <title> "${t}" on ${files.length} pages`);
  console.log(`checked ${htmlFiles.length} HTML files, ${links} internal references`);
}

// 3. Release gate --------------------------------------------------------------
if (args.release) {
  for (const file of walk('src/content', (f) => f.endsWith('.md'))) {
    if (/^fixture:\s*true/m.test(frontmatter(file)))
      errors.push(`development fixture present: ${file}`);
  }
  for (const file of walk('src/content/legal', (f) => f.endsWith('.md'))) {
    if (/^reviewed:\s*false/m.test(frontmatter(file)))
      errors.push(`legal text not reviewed: ${file}`);
    if (/TODO\(/.test(readFileSync(file, 'utf8'))) errors.push(`TODO markers remain in ${file}`);
  }
  const provider = process.env.PUBLIC_CONTACT_PROVIDER ?? 'none';
  if (provider === 'none' && !process.env.PUBLIC_CONTACT_EMAIL) {
    errors.push(
      'no contact channel: set PUBLIC_CONTACT_PROVIDER (+ form id) or PUBLIC_CONTACT_EMAIL',
    );
  }
  if (
    provider === 'formspree' &&
    !/^[A-Za-z0-9]{6,12}$/.test(process.env.PUBLIC_FORMSPREE_FORM_ID ?? '')
  ) {
    errors.push(
      'PUBLIC_CONTACT_PROVIDER=formspree but PUBLIC_FORMSPREE_FORM_ID is missing/invalid',
    );
  }
  if (process.env.SHOW_FIXTURES === 'true') errors.push('SHOW_FIXTURES=true');
  if (process.env.DEPLOY_ENV !== 'production')
    errors.push('DEPLOY_ENV must be "production" for a release build');
  if (/altNeedsReview:\s*true/.test(readFileSync('src/app/config/home.ts', 'utf8'))) {
    errors.push('hero alt text awaits owner review (src/app/config/home.ts altNeedsReview)');
  }
  for (const file of walk('src/content/portfolio', (f) => f.endsWith('.md'))) {
    if (/altNeedsReview:\s*true/.test(readFileSync(file, 'utf8')))
      errors.push(`alt text awaits review: ${file}`);
  }
  if (existsSync('public/og-default.png') && !existsSync('public/og-default.approved')) {
    warnings.push(
      'public/og-default.png is the generated placeholder; replace it and create public/og-default.approved',
    );
  }
  const links = JSON.parse(readFileSync('src/content/social/links.json', 'utf8')) as {
    id: string;
    status: string;
  }[];
  const pending = links.filter((l) => l.status !== 'verified').map((l) => l.id);
  if (pending.length)
    warnings.push(`social profiles awaiting owner confirmation (hidden): ${pending.join(', ')}`);
  if (walk('src/content/products', (f) => f.endsWith('.md')).length === 0)
    warnings.push('no products: shop shows its empty state');
  if (walk('src/content/portfolio', (f) => f.endsWith('.md')).length === 0)
    warnings.push('no portfolio projects: portfolio shows its empty state');
}

for (const w of warnings) console.warn(`warn  ${w}`);
for (const e of errors) console.error(`error ${e}`);
console.log(
  `${errors.length} error(s), ${warnings.length} warning(s)${args.release ? ' [release gate]' : ''}`,
);
if (errors.length) process.exitCode = 1;
