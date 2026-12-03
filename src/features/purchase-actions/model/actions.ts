import {
  MERCADO_LIBRE_HOSTS,
  MERCADO_PAGO_HOSTS,
  safeExternalHref,
} from '@/shared/lib/url/safe-url.ts';

export type PurchaseInput = {
  mercadoPagoUrl?: string | undefined;
  mercadoLibreUrl?: string | undefined;
  inquiry: boolean;
};
import { purchaseVerb, type Availability } from '@/entities/product/model/availability.ts';
export type { Availability };

export type PurchaseAction =
  | { kind: 'mercadopago'; href: string; label: string; external: true; provider: 'Mercado Pago' }
  | { kind: 'mercadolibre'; href: string; label: string; external: true; provider: 'Mercado Libre' }
  | { kind: 'inquiry'; href: string; label: string; external: false };

/**
 * Builds the purchase actions to render. Only seller-provided, allowlisted
 * https links are used — URLs are never constructed from prices. Sold-out
 * items never expose a payment link.
 */
export function buildPurchaseActions(
  purchase: PurchaseInput,
  availability: Availability,
  productTitle: string,
): PurchaseAction[] {
  const actions: PurchaseAction[] = [];
  if (availability !== 'agotado') {
    const mp = safeExternalHref(purchase.mercadoPagoUrl, MERCADO_PAGO_HOSTS);
    if (mp)
      actions.push({
        kind: 'mercadopago',
        href: mp,
        label: `${purchaseVerb[availability]} con Mercado Pago`,
        external: true,
        provider: 'Mercado Pago',
      });
    const ml = safeExternalHref(purchase.mercadoLibreUrl, MERCADO_LIBRE_HOSTS);
    if (ml)
      actions.push({
        kind: 'mercadolibre',
        href: ml,
        label: 'Ver en Mercado Libre',
        external: true,
        provider: 'Mercado Libre',
      });
  }
  if (purchase.inquiry) {
    const params = new URLSearchParams({ motivo: 'tienda', producto: productTitle });
    actions.push({
      kind: 'inquiry',
      href: `/contacto/?${params.toString()}`,
      label: availability === 'agotado' ? 'Consultar reposición' : 'Consultar',
      external: false,
    });
  }
  return actions;
}

/** schema.org ItemAvailability for *visible* availability only. */
export const schemaAvailability: Record<Availability, string> = {
  disponible: 'https://schema.org/InStock',
  preventa: 'https://schema.org/PreOrder',
  'por-encargo': 'https://schema.org/MadeToOrder',
  agotado: 'https://schema.org/OutOfStock',
};
