import { siteConfig } from '@/app/config/site.ts';

/** Formats an amount as currency for the configured locale (default es-AR / ARS). */
export function formatPrice(
  amount: number,
  currency: string = siteConfig.currency,
  locale: string = siteConfig.locale,
): string {
  const fractionDigits = Number.isInteger(amount) ? 0 : 2;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Long Spanish date, rendered in the site time zone to avoid off-by-one days. */
export function formatDate(date: Date, locale: string = siteConfig.locale): string {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: siteConfig.timeZone,
  }).format(date);
}

/**
 * Date-only values from frontmatter (`2026-12-01`) are parsed as UTC midnight;
 * format them in UTC so they never shift to the previous day.
 */
export function formatCalendarDate(date: Date, locale: string = siteConfig.locale): string {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/** Year of a date-only value (UTC, see formatCalendarDate). */
export function formatYear(date: Date): string {
  return String(date.getUTCFullYear());
}

/** Approximate reading time (Spanish ~200 wpm), minimum 1 minute. */
export function readingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
