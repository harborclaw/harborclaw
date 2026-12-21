import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { insightSchema } from './lib/insights';

// Cards live in src/content/insights/<locale>/<slug>.json. The id is the path so en and zh-tw cards may share a slug.
export const collections = {
  insights: defineCollection({
    loader: glob({ pattern: '**/*.json', base: './src/content/insights', generateId: ({ entry }) => entry.replace(/\.json$/, '') }),
    schema: insightSchema,
  }),
};
