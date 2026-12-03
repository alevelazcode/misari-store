import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import {
  blogPostSchema,
  categorySchema,
  pageCopySchema,
  tagSchema,
} from '@/entities/article/model/schema.ts';
import { cosplayProjectSchema } from '@/entities/cosplay-project/model/schema.ts';
import { legalDocSchema } from '@/entities/article/model/schema.ts';
import { productSchema } from '@/entities/product/model/schema.ts';
import { socialLinkSchema, socialPostSchema } from '@/entities/social/model/schema.ts';
import { videoSchema } from '@/entities/video/model/schema.ts';

const blogPosts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: ({ image }) => blogPostSchema(image),
});

const categories = defineCollection({
  loader: file('src/content/taxonomy/categories.json'),
  schema: categorySchema,
});

const tags = defineCollection({
  loader: file('src/content/taxonomy/tags.json'),
  schema: tagSchema,
});

const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages' }),
  schema: pageCopySchema,
});

const legal = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/legal' }),
  schema: legalDocSchema,
});

const cosplayProjects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/portfolio' }),
  schema: ({ image }) => cosplayProjectSchema(image),
});

const products = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/products' }), // photos live in ./img/
  schema: ({ image }) => productSchema(image),
});

const videos = defineCollection({
  loader: file('src/content/videos/youtube.json'),
  schema: videoSchema,
});

const socialLinks = defineCollection({
  loader: file('src/content/social/links.json'),
  schema: socialLinkSchema,
});

const socialPosts = defineCollection({
  loader: file('src/content/social/posts.json'),
  schema: socialPostSchema,
});

export const collections = {
  blogPosts,
  categories,
  tags,
  pages,
  legal,
  cosplayProjects,
  products,
  videos,
  socialLinks,
  socialPosts,
};
