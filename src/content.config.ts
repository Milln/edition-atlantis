import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const languageEnum = z.enum(['de', 'en', 'fr']);

const localizedTextSchema = z.union([
  z.string(),
  z.object({
    de: z
      .object({
        text: z.string(),
        machineTranslated: z.boolean().optional(),
      })
      .optional(),
    en: z
      .object({
        text: z.string(),
        machineTranslated: z.boolean().optional(),
      })
      .optional(),
    fr: z
      .object({
        text: z.string(),
        machineTranslated: z.boolean().optional(),
      })
      .optional(),
  }),
]);

const publications = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/publications' }),
  schema: z.object({
    title: z.string(),
    author: reference('authors'),
    publicationDate: z.coerce.date().nullable().optional(),
    isbn10: z.string().nullable().optional(),
    isbn13: z.string().nullable().optional(),
    pageCount: z.number().nullable().optional(),
    binding: z.string().nullable().optional(),
    format: z.string().nullable().optional(),
    weight: z.number().nullable().optional(),
    description: localizedTextSchema,
    cover: z.string(),
    back: z.string().nullable().optional(),
    price: z.number().nullable().optional(),
    coAuthors: z.array(reference('authors')).nullable().optional(),
    language: z.union([languageEnum, z.array(languageEnum).min(1)]),
    category: z.string().nullable().optional(),
    downloads: z
      .array(
        z.object({
          label: z.string(),
          file: z.string(),
        })
      )
      .nullable()
      .optional(),
  }),
});

const authors = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/authors' }),
  schema: z.object({
    name: z.string(),
    bio: localizedTextSchema,
    photo: z.string(),
  }),
});

export const collections = {
  publications,
  authors,
};
