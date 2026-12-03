import { test } from '@playwright/test';

/** Responsive screenshots for visual review → screenshots/<page>-<width>.png */
const pages = [
  { name: 'home', path: '/' },
  { name: 'portfolio', path: '/portfolio/' },
  { name: 'portfolio-detail', path: '/portfolio/fixture-proyecto-luna/' },
  { name: 'videos', path: '/videos/' },
  { name: 'shop', path: '/tienda/' },
  { name: 'shop-encargo', path: '/tienda/por-encargo/' },
  { name: 'product', path: '/tienda/fixture-peluche-importado/' },
  { name: 'blog', path: '/blog/' },
  { name: 'article', path: '/blog/taza-de-te-verde-y-miel/' },
  { name: 'about', path: '/sobre-mi/' },
  { name: 'contact', path: '/contacto/' },
  { name: '404', path: '/no-existe/' },
];
const widths = [360, 768, 1440];

for (const p of pages) {
  for (const width of widths) {
    test(`${p.name} @ ${width}`, async ({ page }) => {
      await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
      await page.setViewportSize({ width, height: 900 });
      await page.goto(p.path);
      await page.evaluate(async () => {
        // Trigger lazy images, then wait for every image and font.
        for (let y = 0; y < document.body.scrollHeight; y += 600) {
          window.scrollTo({ top: y, behavior: 'instant' });
          await new Promise((r) => setTimeout(r, 40));
        }
        window.scrollTo({ top: 0, behavior: 'instant' });
        const settle = (img: HTMLImageElement) =>
          Promise.race([img.decode().catch(() => null), new Promise((r) => setTimeout(r, 3000))]);
        await Promise.all([...document.images].map((img) => (img.complete ? null : settle(img))));
        await document.fonts.ready;
      });
      await page.screenshot({ path: `screenshots/${p.name}-${width}.png`, fullPage: true });
    });
  }
}
