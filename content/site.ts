/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  SITE CONFIG — identity, links and every piece of homepage copy.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  Projects and writing live in the MDX files beside this one. Everything else
 *  a visitor reads on the homepage comes from here, validated at build time so
 *  a typo fails `npm run build` rather than shipping.
 *
 *  Placeholders are marked `TODO(content)`. `npm run content:todo` lists them.
 */
import { z } from 'astro/zod';

const href = z
  .string()
  .regex(/^(https?:\/\/|mailto:|\/)/, 'absolute http(s), mailto:, or root-relative');

const schema = z.object({
  name: z.string().min(1),
  /** Short form for the header wordmark and OG card. */
  role: z.string().min(1),
  employer: z.object({ name: z.string().min(1), href }),
  location: z.string().min(1),
  email: z.email(),

  hero: z.object({
    headline: z.string().min(1),
    subhead: z.string().min(1),
    /** The mono line under the CTAs. */
    status: z.string().min(1),
  }),

  /** Four blocks, one line each. Mono numeral + short label. */
  stats: z
    .array(z.object({ value: z.string().min(1), label: z.string().min(1) }))
    .length(4),

  focus: z
    .array(z.object({ title: z.string().min(1), body: z.string().min(1) }))
    .length(3),

  about: z.object({
    paragraphs: z.array(z.string().min(1)).min(1),
    portrait: z.object({ src: href, alt: z.string().min(1) }),
  }),

  contact: z.object({
    line: z.string().min(1),
    /** Rendered in this order. */
    links: z.array(
      z.object({ label: z.string().min(1), handle: z.string().min(1), href }),
    ),
    /** Root-relative path under public/, or omit to hide the button. */
    resume: href.optional(),
  }),

  seo: z.object({
    title: z.string().min(1),
    /** 50–160 characters. */
    description: z.string().min(50).max(160),
  }),
});

export type Site = z.infer<typeof schema>;

const NAME = 'Andrii Barabash';

const site = {
  name: NAME,
  role: 'Product Manager',
  employer: { name: 'S&P Dow Jones Indices', href: 'https://www.spglobal.com/spdji/' },
  location: 'New York City',
  email: 'andrii.barabash@gmail.com',

  hero: {
    headline:
      'Product manager building at the seam between institutional finance and digital assets.',
    subhead:
      'Twelve years shipping software — index infrastructure, tokenization and on-chain data, and the unglamorous plumbing that makes both usable by institutions. Currently at S&P Dow Jones Indices in New York.',
    status: 'New York City · Open to senior product roles',
  },

  stats: [
    { value: '12 yrs', label: 'product, design, and research' },
    { value: '17', label: 'web and mobile products shipped end to end' },
    { value: '2', label: 'B2B SaaS initiatives led from zero' },
    { value: 'NYC', label: 'public school portfolio assessed on a platform I led' },
  ],

  focus: [
    {
      title: 'Index & market infrastructure',
      body: 'Index mechanics end to end — inception, prototyping, launch, ongoing governance — and the internal systems that carry a product through that lifecycle. Fluent in NAV, futures, basis points, and AUM mechanics, and in what index operations teams actually do all day.',
    },
    {
      title: 'Tokenization & on-chain data',
      body: 'Bridging on-chain activity and institutional data models: normalization, reconciliation, and reporting for portfolios that hold both. Working knowledge of DeFi protocols, liquid staking, bridging, and on-chain analytics.',
    },
    {
      title: 'Model risk & AI in finance',
      body: 'Where SR 11-7-era model governance meets GenAI and agentic systems. Validation, controls, and the evidence a second line of defense needs before a model reaches production.',
    },
  ],

  about: {
    paragraphs: [
      'I started in design and research, moved through business analysis, and have spent the last several years in product — which means I can sit with an engineer, an index analyst, and a compliance officer in the same room and keep everyone in the same conversation. I care most about financial infrastructure that is being rebuilt right now: tokenized assets, the data layer underneath them, and the governance that determines whether any of it is allowed into a real portfolio.',
      'Outside work: Catskills traverses, vinyl, and a recurring dinner series for people building in markets and crypto.',
    ],
    /* TODO(content): replace public/portrait.jpg (placeholder committed). */
    portrait: { src: '/portrait.jpg', alt: `Portrait of ${NAME}` },
  },

  contact: {
    line: 'Open to senior product roles and to conversations about tokenization infrastructure, index products, and model risk.',
    links: [
      {
        label: 'Email',
        handle: 'andrii.barabash@gmail.com',
        href: 'mailto:andrii.barabash@gmail.com',
      },
      /* TODO(content): LinkedIn and X handles. */
      {
        label: 'LinkedIn',
        handle: '/in/andriibarabash',
        href: 'https://www.linkedin.com/in/andriibarabash',
      },
      {
        label: 'GitHub',
        handle: '@andrii-barabash',
        href: 'https://github.com/andrii-barabash',
      },
      { label: 'X', handle: '@andriibarabash', href: 'https://x.com/andriibarabash' },
    ],
    /* TODO(content): replace public/resume.pdf (placeholder committed). */
    resume: '/resume.pdf',
  },

  seo: {
    title: `${NAME} — Product Manager, Institutional Finance & Digital Assets`,
    description:
      'Product manager building at the seam between institutional finance and digital assets. Index infrastructure, tokenization and on-chain data, in New York.',
  },
} satisfies Site;

/** Parsed at module load, so invalid content fails the build. */
export default schema.parse(site);
