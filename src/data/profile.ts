/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  THE ONLY FILE YOU NEED TO EDIT TO CHANGE WHAT THE SITE SAYS.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  Every string rendered on the site comes from here. The schema below is
 *  parsed at build time, so a typo or a missing field fails `npm run build`
 *  instead of shipping a broken page.
 *
 *  Placeholders are marked `TODO(content)`. Run `npm run content:todo` to list
 *  the ones you have left.
 */
import { z } from 'astro/zod';

/** http(s), mailto: or a root-relative path. */
const href = z
  .string()
  .regex(
    /^(https?:\/\/|mailto:|\/)/,
    'href must be absolute http(s), a mailto: address, or root-relative',
  );

/** `YYYY`, `YYYY-MM`, or the literal `present`. */
const timepoint = z.union([z.string().regex(/^\d{4}(-\d{2})?$/), z.literal('present')]);

const profileSchema = z.object({
  /** Used for the <title>, the hero, JSON-LD and the copyright line. */
  name: z.string().min(1),
  /** Short professional title. Shown under the name and in search results. */
  role: z.string().min(1),
  location: z.string().min(1),
  /** IANA zone, e.g. "Europe/Kyiv". Rendered as a live local clock. */
  timezone: z.string().min(1),

  /** One sentence. The largest block of prose on the page — make it count. */
  tagline: z.string().min(1),

  availability: z.object({
    open: z.boolean(),
    note: z.string().min(1),
  }),

  /** Paragraphs for the About section. Two or three is the sweet spot. */
  about: z.array(z.string().min(1)).min(1),

  /** What you do, broken into named areas. Three or four reads best. */
  focus: z.array(z.object({ title: z.string().min(1), body: z.string().min(1) })).min(1),

  experience: z
    .array(
      z.object({
        org: z.string().min(1),
        role: z.string().min(1),
        start: timepoint,
        end: timepoint,
        summary: z.string().min(1),
        href: href.optional(),
      }),
    )
    .min(1),

  /** Off-site presence. Rendered as a hairline-separated index. */
  links: z
    .array(
      z.object({
        label: z.string().min(1),
        handle: z.string().min(1),
        href,
      }),
    )
    .min(1),

  contact: z.object({
    email: z.email(),
    note: z.string().min(1),
  }),

  seo: z.object({
    /** Falls back to `${name} — ${role}` when omitted. */
    title: z.string().min(1).optional(),
    description: z.string().min(50).max(160),
  }),
});

export type Profile = z.infer<typeof profileSchema>;

const data = {
  name: 'Andrii Barabash',
  role: 'Software Engineer' /* TODO(content): your actual title */,
  location: 'Remote' /* TODO(content): city, country */,
  timezone: 'Europe/Kyiv' /* TODO(content): your IANA timezone */,

  /* TODO(content): one sentence, first person, no buzzwords. */
  tagline: 'I design and build software systems that stay understandable as they grow.',

  availability: {
    open: true,
    /* TODO(content) */
    note: 'Open to new work',
  },

  /* TODO(content): two or three paragraphs, written the way you talk. */
  about: [
    'I work on the parts of a product that have to keep working: the data model, the boundaries between services, the paths that fail at three in the morning. Most of what I do is removing accidental complexity so the essential complexity is visible.',
    'I care about the unglamorous parts — instrumentation, migration paths, the second and third year of a codebase. Software that is pleasant to change tends to be software that survives.',
  ],

  /* TODO(content): rename these to match what you actually do. */
  focus: [
    {
      title: 'Systems & architecture',
      body: 'Designing services and data models that hold their shape under load and under change. Making the failure modes explicit before they are discovered.',
    },
    {
      title: 'Product engineering',
      body: 'Shipping user-facing work end to end — from the interface down through the query. Short feedback loops, small reversible steps.',
    },
    {
      title: 'Developer experience',
      body: 'Build pipelines, typed contracts and test suites that make the right change the easy one. Tooling is a product with an internal audience.',
    },
  ],

  /* TODO(content): replace with your real history, most recent first. */
  experience: [
    {
      org: 'Independent',
      role: 'Consulting Engineer',
      start: '2023',
      end: 'present',
      summary:
        'Short engagements with product teams: architecture reviews, performance work, and getting stalled migrations across the line.',
    },
    {
      org: 'Previous Company',
      role: 'Senior Software Engineer',
      start: '2020',
      end: '2023',
      summary:
        'Owned the platform layer behind the customer-facing product. Led the move to a typed service boundary and cut deploy time from hours to minutes.',
    },
    {
      org: 'Earlier Company',
      role: 'Software Engineer',
      start: '2018',
      end: '2020',
      summary:
        'Full-stack product work across web and API. Built the reporting pipeline that became the company default.',
    },
  ],

  /* TODO(content): delete the ones you do not use. */
  links: [
    {
      label: 'GitHub',
      handle: '@andrii-barabash',
      href: 'https://github.com/andrii-barabash',
    },
    {
      label: 'LinkedIn',
      handle: '/in/andriibarabash',
      href: 'https://www.linkedin.com/in/andriibarabash',
    },
  ],

  contact: {
    email:
      'andrii.barabash@gmail.com' /* TODO(content): swap for a domain address if you prefer */,
    note: 'Best reached by email. I read everything and reply to anything specific.',
  },

  seo: {
    /* TODO(content): 50–160 characters, written for a human reading search results. */
    description:
      'Andrii Barabash is a software engineer working on systems architecture, product engineering and developer experience.',
  },
} satisfies Profile;

/** Parsed at module load, so invalid content fails the build. */
export const profile: Profile = profileSchema.parse(data);

export const siteTitle = profile.seo.title ?? `${profile.name} — ${profile.role}`;
