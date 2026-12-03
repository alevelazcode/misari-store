/**
 * JSON-LD builders. Each builder only emits properties that are visible on
 * the page that uses it (no invented ratings, reviews, GTINs or claims).
 */
import { siteConfig } from '@/app/config/site.ts';

const abs = (path: string, site: URL | undefined) =>
  new URL(path, site ?? 'https://misarigami.com').href;

export function personJsonLd(site: URL | undefined, sameAs: string[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': abs('/#person', site),
    name: siteConfig.name,
    url: abs('/', site),
    sameAs,
  };
}

export function websiteJsonLd(site: URL | undefined) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': abs('/#website', site),
    name: siteConfig.name,
    url: abs('/', site),
    inLanguage: siteConfig.locale,
    publisher: { '@id': abs('/#person', site) },
  };
}

export function breadcrumbJsonLd(items: { label: string; href: string }[], site: URL | undefined) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.label,
      item: abs(item.href, site),
    })),
  };
}

export function blogPostingJsonLd(input: {
  site: URL | undefined;
  path: string;
  title: string;
  description: string;
  publishedAt: Date;
  updatedAt?: Date | undefined;
  section: string[];
  keywords: string[];
  image?: string | undefined;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: input.title,
    description: input.description,
    datePublished: input.publishedAt.toISOString(),
    dateModified: (input.updatedAt ?? input.publishedAt).toISOString(),
    inLanguage: siteConfig.locale,
    mainEntityOfPage: abs(input.path, input.site),
    url: abs(input.path, input.site),
    author: { '@id': abs('/#person', input.site), '@type': 'Person', name: siteConfig.name },
    ...(input.section.length ? { articleSection: input.section } : {}),
    ...(input.keywords.length ? { keywords: input.keywords.join(', ') } : {}),
    ...(input.image ? { image: abs(input.image, input.site) } : {}),
  };
}

export function videoObjectJsonLd(input: {
  site: URL | undefined;
  id: string;
  title: string;
  publishedAt: Date;
  thumbnail: string;
}) {
  return {
    '@type': 'VideoObject',
    name: input.title,
    description: input.title,
    uploadDate: input.publishedAt.toISOString(),
    thumbnailUrl: abs(input.thumbnail, input.site),
    embedUrl: `https://www.youtube-nocookie.com/embed/${input.id}`,
    contentUrl: `https://www.youtube.com/watch?v=${input.id}`,
  };
}

export function productJsonLd(input: {
  site: URL | undefined;
  path: string;
  name: string;
  description: string;
  images: string[];
  category: string;
  condition?: 'nuevo' | 'usado' | undefined;
  offer?: { price: number; currency: string; availability: string } | undefined;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: input.name,
    description: input.description,
    image: input.images.map((i) => abs(i, input.site)),
    category: input.category,
    url: abs(input.path, input.site),
    ...(input.offer
      ? {
          offers: {
            '@type': 'Offer',
            price: input.offer.price.toFixed(2),
            priceCurrency: input.offer.currency,
            availability: input.offer.availability,
            url: abs(input.path, input.site),
            ...(input.condition
              ? {
                  itemCondition:
                    input.condition === 'nuevo'
                      ? 'https://schema.org/NewCondition'
                      : 'https://schema.org/UsedCondition',
                }
              : {}),
          },
        }
      : {}),
  };
}
