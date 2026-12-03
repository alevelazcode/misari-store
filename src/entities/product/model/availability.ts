/**
 * Purchase modes. The shop is organised primarily by how a product can be
 * bought; categories are a secondary filter.
 */
export const availabilityStates = ['disponible', 'preventa', 'por-encargo', 'agotado'] as const;
export type Availability = (typeof availabilityStates)[number];

export const availabilityLabels: Record<Availability, string> = {
  disponible: 'Disponible',
  preventa: 'Preventa',
  'por-encargo': 'Por encargo',
  agotado: 'Agotado',
};

/** Shop segments (each has its own static route; "agotado" only appears inside "todo"). */
export const shopSegments = [
  {
    id: 'todo',
    path: '/tienda/',
    label: 'Todo',
    title: 'Toda la tienda',
    description: 'Todo el catálogo: disponibles, preventas y encargos.',
  },
  {
    id: 'disponible',
    path: '/tienda/disponible/',
    label: 'Disponible',
    title: 'Disponible ahora',
    description: 'Productos con stock, listos para comprar.',
  },
  {
    id: 'preventa',
    path: '/tienda/preventa/',
    label: 'Preventa',
    title: 'Preventa',
    description: 'Resérvalo antes de que llegue. La fecha estimada está en cada producto.',
  },
  {
    id: 'por-encargo',
    path: '/tienda/por-encargo/',
    label: 'Por encargo',
    title: 'Por encargo',
    description:
      'Lo pido o lo preparo especialmente para ti. El tiempo estimado está en cada producto.',
  },
] as const;
export type ShopSegmentId = (typeof shopSegments)[number]['id'];

/** Route names a product slug must never take. */
export const RESERVED_SHOP_SLUGS = ['disponible', 'preventa', 'por-encargo', 'envios'];

/** Sort: buyable first, sold out last. */
export const availabilityRank: Record<Availability, number> = {
  disponible: 0,
  preventa: 1,
  'por-encargo': 2,
  agotado: 3,
};

/** Verb used on the primary payment button. */
export const purchaseVerb: Record<Availability, string> = {
  disponible: 'Comprar',
  preventa: 'Reservar',
  'por-encargo': 'Encargar',
  agotado: 'Comprar',
};
