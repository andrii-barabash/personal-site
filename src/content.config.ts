import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

/**
 * Content collections. Files live in /content at the repo root (not src/) so
 * writing a new project or post never means touching application code.
 *
 * The slug is the filename: content/projects/foo.mdx -> /work/foo. Set `slug`
 * in frontmatter only when the URL should differ from the filename.
 */

const projects = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './content/projects' }),
  schema: z.object({
    title: z.string().min(1),
    slug: z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .optional(),
    summary: z.string().min(1),
    role: z.string().min(1),
    /** Start year. Combined with `status` to render "2025–" for ongoing work. */
    year: z.number().int().min(2000).max(2100),
    tags: z.array(z.string().min(1)).min(1),
    featured: z.boolean().default(false),
    /** Root-relative path under public/. Optional and rendered small. */
    cover: z.string().startsWith('/').optional(),
    status: z.enum(['shipped', 'ongoing', 'archived']).default('shipped'),
  }),
});

const writing = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './content/writing' }),
  schema: z.object({
    title: z.string().min(1),
    slug: z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .optional(),
    date: z.coerce.date(),
    /** One-line dek shown in lists. */
    dek: z.string().min(1),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects, writing };
