import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** Block every non-local request: the site must work fully offline from third parties. */
async function isolate(page: Page) {
  const external: string[] = [];
  await page.route(/^https?:\/\/(?!localhost)/, (route) => {
    external.push(route.request().url());
    return route.abort();
  });
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !/net::ERR_FAILED|ERR_BLOCKED/.test(msg.text()))
      errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  return { external, errors };
}

const primaryRoutes = [
  { path: '/', heading: /Pequeños tesoros mágicos/ },
  { path: '/tienda/por-encargo/', heading: /Por encargo/ },
  { path: '/tienda/preventa/', heading: /Preventa/ },
  { path: '/tienda/disponible/', heading: /Disponible ahora/ },
  { path: '/portfolio/', heading: /Personajes y sesiones/ },
  { path: '/videos/', heading: /Videos/ },
  { path: '/blog/', heading: /Letras/ },
  { path: '/tienda/', heading: /Pequeños tesoros/ },
  { path: '/sobre-mi/', heading: /Misari Gami/ },
  { path: '/contacto/', heading: /Moshi moshi/ },
  { path: '/privacidad/', heading: /privacidad/i },
  { path: '/cookies/', heading: /cookies/i },
  { path: '/terminos/', heading: /Términos/ },
  { path: '/tienda/envios/', heading: /Envíos/ },
];

test.describe('routes', () => {
  for (const route of primaryRoutes) {
    test(`${route.path} renders without errors or third-party requests`, async ({ page }) => {
      const { external, errors } = await isolate(page);
      const response = await page.goto(route.path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveText(route.heading);
      await expect(page.locator('html')).toHaveAttribute('lang', 'es-AR');
      expect(await page.locator('meta[http-equiv="content-security-policy"]').count()).toBe(1);
      expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toMatch(
        /^https:\/\//,
      );
      // Third-party media must not load before activation.
      expect(external).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test('404 page is useful', async ({ page }) => {
    const response = await page.goto('/esta-pagina-no-existe/');
    expect(response?.status()).toBe(404);
    await expect(page.locator('h1')).toContainText('se perdió');
    await expect(page.getByRole('link', { name: 'Blog', exact: true }).first()).toBeVisible();
  });

  test('legacy WordPress URL redirects to the new blog route', async ({ page }) => {
    await page.goto('/taza-de-te-verde-y-miel/');
    await expect(page).toHaveURL(/\/blog\/taza-de-te-verde-y-miel\/$/);
    await expect(page.locator('h1')).toHaveText('Taza de té verde y miel');
  });
});

test.describe('navigation', () => {
  test('primary navigation reaches every section', async ({ page, isMobile }) => {
    await isolate(page);
    await page.goto('/');
    for (const label of ['Tienda', 'Encargos', 'Portfolio', 'Videos', 'Blog', 'Sobre mí']) {
      if (isMobile) await page.getByRole('button', { name: 'Menú' }).click();
      const nav = page.getByRole('navigation', {
        name: isMobile ? 'Principal (móvil)' : 'Principal',
        exact: true,
      });
      await nav.getByRole('link', { name: label, exact: true }).click();
      await expect(page.locator('h1')).toBeVisible();
      const current = page.locator(
        `${isMobile ? '#mobile-menu' : 'nav[aria-label="Principal"]'} a[aria-current="page"]`,
      );
      await expect(current).toHaveText(new RegExp(`^${label}`));
    }
  });

  test('mobile menu opens, closes with Escape and restores focus', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile only');
    await isolate(page);
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Menú' });
    await toggle.click();
    const menu = page.locator('#mobile-menu');
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Videos' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(toggle).toBeFocused();
  });

  test('skip link is the first focus stop and moves focus to main', async ({ page }) => {
    await isolate(page);
    await page.goto('/blog/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Saltar al contenido' });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
  });
});

test.describe('portfolio', () => {
  test('filter narrows results, announces count and syncs the URL', async ({ page }) => {
    await isolate(page);
    await page.goto('/portfolio/');
    const items = page.locator('#project-list > li');
    await expect(items).toHaveCount(3);
    await page.locator('[data-collection-filter] label', { hasText: 'Maquillaje' }).click();
    await expect(page.locator('#project-list > li:visible')).toHaveCount(1);
    await expect(page.getByRole('status')).toHaveText('1 proyecto');
    await expect(page).toHaveURL(/type=maquillaje/);
    await expect(page.getByRole('radio', { name: 'Maquillaje' })).toBeChecked();
    await page.getByRole('button', { name: 'Limpiar filtros' }).click();
    await expect(page.locator('#project-list > li:visible')).toHaveCount(3);
  });

  test('filter state is restored from the URL', async ({ page }) => {
    await isolate(page);
    await page.goto('/portfolio/?franchise=Franquicia%20de%20ejemplo%20A');
    await expect(page.locator('#project-list > li:visible')).toHaveCount(2);
  });

  test('gallery lightbox opens as a modal dialog and restores focus', async ({ page }) => {
    await isolate(page);
    await page.goto('/portfolio/fixture-proyecto-luna/');
    const first = page.locator('[data-lightbox-item]').first();
    await first.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Imagen ampliada' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('1 de 3')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(dialog.getByText('2 de 3')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(first).toBeFocused();
  });
});

test.describe('shop', () => {
  test('product shows only safe, allowlisted outbound purchase actions', async ({ page }) => {
    await isolate(page);
    await page.goto('/tienda/fixture-peluche-importado/');
    const mp = page.locator('[data-action="mercadopago"]');
    const ml = page.locator('[data-action="mercadolibre"]');
    await expect(mp).toHaveAttribute('href', /^https:\/\/mpago\.la\//);
    await expect(mp).toHaveAttribute('target', '_blank');
    await expect(mp).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(mp).toContainText('se abre Mercado Pago en una pestaña nueva');
    await expect(ml).toHaveAttribute('href', /^https:\/\/articulo\.mercadolibre\.com\.ar\//);
    await expect(page.getByText('Este sitio no procesa ni guarda datos de pago')).toBeVisible();
    const inquiry = page.locator('[data-action="inquiry"]');
    await expect(inquiry).toHaveAttribute('href', /\/contacto\/\?motivo=tienda&producto=/);
  });

  test('sold-out product never exposes a payment link', async ({ page }) => {
    await isolate(page);
    await page.goto('/tienda/fixture-print/');
    await expect(
      page.locator('[data-action="mercadopago"], [data-action="mercadolibre"]'),
    ).toHaveCount(0);
    await expect(page.getByText('no tiene un canal de compra disponible')).toBeVisible();
  });

  test('inquiry link pre-fills the contact form', async ({ page }) => {
    await isolate(page);
    await page.goto('/tienda/fixture-peluca/');
    await page.locator('[data-action="inquiry"]').click();
    await expect(page.getByLabel('Motivo')).toHaveValue('tienda');
    await expect(page.getByRole('textbox', { name: 'Mensaje', exact: true })).toHaveValue(
      /Peluca lila/,
    );
  });
});

test.describe('shop by purchase mode', () => {
  test('product page shows price and correct purchase verbs', async ({ page }) => {
    await isolate(page);
    await page.goto('/tienda/fixture-peluche-importado/');
    await expect(page.locator('[data-action="mercadopago"]')).toContainText(
      'Comprar con Mercado Pago',
    );
    await expect(page.getByText('$ 25.000').first()).toBeVisible();
    await page.goto('/tienda/fixture-figura/');
    await expect(page.locator('[data-action="mercadopago"]')).toContainText(
      'Reservar con Mercado Pago',
    );
    await expect(page.getByText('llega en marzo').first()).toBeVisible();
    await page.goto('/tienda/fixture-orejas/');
    await expect(page.locator('[data-action="mercadopago"]')).toContainText(
      'Encargar con Mercado Pago',
    );
    await expect(page.getByText('Desde').first()).toBeVisible();
  });

  test('segment pages list only their purchase mode and mark the active tab', async ({ page }) => {
    await isolate(page);
    await page.goto('/tienda/por-encargo/');
    const tabs = page.getByRole('navigation', { name: 'Cómo comprar' });
    await expect(tabs.getByRole('link', { name: /Por encargo/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
    const cards = page.locator('#product-list [data-availability]');
    await expect(cards.first()).toBeVisible();
    for (const v of await cards.evaluateAll((els) =>
      els.map((e) => e.getAttribute('data-availability')),
    )) {
      expect(v).toBe('por-encargo');
    }
    await tabs.getByRole('link', { name: /Todo/ }).click();
    await expect(page).toHaveURL(/\/tienda\/$/);
  });

  test('catalog lists every product, filters by category chip, sold out last', async ({ page }) => {
    await isolate(page);
    await page.goto('/tienda/');
    await expect(page.locator('#product-list > li')).toHaveCount(8);
    await expect(
      page.locator('#product-list > li').last().locator('[data-availability]'),
    ).toHaveAttribute('data-availability', 'agotado');
    await page.locator('[data-collection-filter] label', { hasText: 'Maquillaje' }).click();
    await expect(page.locator('#product-list > li:visible')).toHaveCount(1);
    await expect(page).toHaveURL(/category=maquillaje/);
  });

  test('home puts the shop first', async ({ page }) => {
    await isolate(page);
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Ver la tienda' })).toBeVisible();
    await expect(
      page.locator('section[aria-labelledby="featured-title"] [data-availability]').first(),
    ).toBeVisible();
  });
});

test.describe('media consent facade', () => {
  test('YouTube loads only after activation, via youtube-nocookie, with a direct fallback', async ({
    page,
  }) => {
    const { external } = await isolate(page);
    await page.goto('/videos/');
    const card = page.locator('#video-list > li article').first();
    await expect(card.getByRole('link', { name: /Ver en YouTube/ })).toHaveAttribute(
      'href',
      /^https:\/\/www\.youtube\.com\//,
    );
    expect(external).toEqual([]);
    await card.getByRole('button', { name: /Reproducir/ }).click();
    const iframe = card.locator('iframe');
    await expect(iframe).toHaveAttribute(
      'src',
      /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}\?/,
    );
    await expect(iframe).toBeFocused();
    // Player blocked (offline) → layout intact and direct link still usable.
    await expect(card.getByRole('link', { name: /Ver en YouTube/ })).toBeVisible();
    expect(external.every((u) => u.startsWith('https://www.youtube-nocookie.com/'))).toBe(true);
  });

  test('video category filter works', async ({ page }) => {
    await isolate(page);
    await page.goto('/videos/?category=cosplay');
    const visible = page.locator('#video-list > li:visible');
    await expect(visible.first()).toBeVisible();
    for (const meta of await visible.locator('.meta span').first().allTextContents())
      expect(meta).toBe('Cosplay');
  });
});

test.describe('contact form', () => {
  test('client validation links errors to fields and focuses the summary', async ({ page }) => {
    await isolate(page);
    await page.goto('/contacto/');
    await page.getByRole('button', { name: 'Enviar mensaje' }).click();
    const summary = page.locator('[data-error-summary]');
    await expect(summary).toBeVisible();
    await expect(summary).toBeFocused();
    const name = page.getByLabel('Nombre');
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expect(name).toHaveAccessibleDescription(/Escribe tu nombre/);
    await page.getByLabel('Correo electrónico').fill('no-es-correo');
    await page.getByRole('button', { name: 'Enviar mensaje' }).click();
    await expect(page.getByLabel('Correo electrónico')).toHaveAccessibleDescription(
      /Revisa el formato/,
    );
  });

  async function fillValid(page: Page) {
    await page.getByLabel('Nombre').fill('Persona de prueba');
    await page.getByLabel('Correo electrónico').fill('prueba@example.com');
    await page.getByLabel('Motivo').selectOption('colaboracion');
    await page
      .getByRole('textbox', { name: 'Mensaje', exact: true })
      .fill('Hola, este es un mensaje de prueba automatizada.');
    await page.getByLabel(/Acepto que mis datos/).check();
  }

  test('successful submission shows the success state', async ({ page }) => {
    await isolate(page);
    await page.route('https://formspree.io/**', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }),
    );
    await page.goto('/contacto/');
    await fillValid(page);
    await page.getByRole('button', { name: 'Enviar mensaje' }).click();
    await expect(page.getByText('¡Mensaje enviado!')).toBeVisible();
    await expect(page.locator('[data-contact-success]')).toBeFocused();
  });

  test('quota exhausted (429) never pretends success and reveals the fallback', async ({
    page,
  }) => {
    await isolate(page);
    await page.route('https://formspree.io/**', (route) =>
      route.fulfill({ status: 429, body: '{}' }),
    );
    await page.goto('/contacto/');
    await fillValid(page);
    await page.getByRole('button', { name: 'Enviar mensaje' }).click();
    await expect(page.getByRole('status')).toContainText('Tu mensaje no se envió');
    await expect(page.locator('[data-contact-fallback]')).toBeVisible();
    await expect(page.getByText('¡Mensaje enviado!')).toBeHidden();
  });

  test('provider unreachable shows an error and the fallback', async ({ page }) => {
    await isolate(page); // formspree.io is aborted like every external host
    await page.goto('/contacto/');
    await fillValid(page);
    await page.getByRole('button', { name: 'Enviar mensaje' }).click();
    await expect(page.getByRole('status')).toContainText('No se pudo conectar');
    await expect(page.locator('[data-contact-fallback]')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Enviar mensaje' })).toBeEnabled();
  });
});

test.describe('blog', () => {
  test('index paginates and links to generated articles', async ({ page }) => {
    await isolate(page);
    await page.goto('/blog/');
    await expect(page.locator('.feed > li')).toHaveCount(12);
    await page.getByRole('link', { name: 'Anteriores →' }).click();
    await expect(page).toHaveURL(/\/blog\/pagina\/2\/$/);
    const first = page.locator('.feed h2 a').first();
    const title = await first.textContent();
    await first.click();
    await expect(page.locator('h1')).toHaveText(title ?? '');
    await expect(page.locator('script[type="application/ld+json"]').first()).toBeAttached();
  });

  test('category archive and RSS feed exist', async ({ page, request }) => {
    await isolate(page);
    await page.goto('/blog/categoria/poemas-y-versos/');
    await expect(page.locator('h1')).toHaveText('Poemas y versos');
    const rss = await request.get('/blog/rss.xml');
    expect(rss.status()).toBe(200);
    expect(await rss.text()).toContain('<rss');
  });

  test('draft posts are not published', async ({ request }) => {
    const res = await request.get('/blog/crioterapia-estetica/');
    expect(res.status()).toBe(404);
  });
});

test.describe('accessibility (axe, WCAG 2.2 AA)', () => {
  const pages = [
    '/',
    '/portfolio/',
    '/portfolio/fixture-proyecto-luna/',
    '/videos/',
    '/tienda/',
    '/tienda/fixture-peluche-importado/',
    '/tienda/por-encargo/',
    '/blog/',
    '/blog/taza-de-te-verde-y-miel/',
    '/blog/categoria/poemas-y-versos/',
    '/sobre-mi/',
    '/contacto/',
    '/privacidad/',
    '/tienda/envios/',
    '/no-existe/',
  ];
  for (const path of pages) {
    test(`no axe violations on ${path}`, async ({ page }) => {
      // Reduced motion → entrance/scroll/ambient animations resolve instantly,
      // so contrast is measured on the final rendered state.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await isolate(page);
      await page.goto(path);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const summary = results.violations.map(
        (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
      );
      expect(summary).toEqual([]);
    });
  }

  test('reduced motion disables animations', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await isolate(page);
    await page.goto('/');
    const duration = await page
      .locator('.reveal')
      .first()
      .evaluate((el) => getComputedStyle(el).animationDuration);
    expect(parseFloat(duration)).toBeLessThan(0.05);
  });

  test('page reflows at 320px without horizontal scrolling', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 320, height: 800 });
    for (const path of [
      '/',
      '/tienda/',
      '/tienda/por-encargo/',
      '/videos/',
      '/portfolio/',
      '/blog/taza-de-te-verde-y-miel/',
      '/tienda/fixture-peluche-importado/',
      '/contacto/',
    ]) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
});
