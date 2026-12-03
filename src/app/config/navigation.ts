export type NavItem = { href: string; label: string };

/** Shop-first navigation. Blog taxonomy lives on /blog/. */
export const primaryNav: NavItem[] = [
  { href: '/tienda/', label: 'Tienda' },
  { href: '/tienda/por-encargo/', label: 'Encargos' },
  { href: '/portfolio/', label: 'Portfolio' },
  { href: '/videos/', label: 'Videos' },
  { href: '/blog/', label: 'Blog' },
  { href: '/sobre-mi/', label: 'Sobre mí' },
];

export const contactNav: NavItem = { href: '/contacto/', label: 'Contacto' };

export const legalNav: NavItem[] = [
  { href: '/tienda/envios/', label: 'Envíos y compras' },
  { href: '/privacidad/', label: 'Privacidad' },
  { href: '/cookies/', label: 'Cookies' },
  { href: '/terminos/', label: 'Términos' },
];

/** Most specific nav item wins (so /tienda/por-encargo/ marks "Encargos", not "Tienda"). */
export function currentHref(
  pathname: string,
  items: NavItem[] = [...primaryNav, contactNav],
): string | undefined {
  const normalized = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return items
    .filter((i) => (i.href === '/' ? normalized === '/' : normalized.startsWith(i.href)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}
