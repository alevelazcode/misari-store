import { getCollection, type CollectionEntry } from 'astro:content';

export type SocialLink = CollectionEntry<'socialLinks'>;

/** Only owner-verified profiles are ever rendered. */
export async function getVerifiedSocialLinks(): Promise<SocialLink[]> {
  const links = await getCollection('socialLinks', ({ data }) => data.status === 'verified');
  return links.sort((a, b) => a.data.order - b.data.order);
}

export async function getSocialPosts() {
  return getCollection('socialPosts');
}
