// @ts-check
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

/**
 * The canonical origin of the site. Used for <link rel="canonical">, Open Graph
 * URLs, the sitemap and robots.txt.
 *
 * Set SITE_URL in CI / Cloudflare Pages to override without touching source.
 * TODO: replace the fallback with your Squarespace domain once DNS is cut over.
 */
// `||`, not `??`: GitHub Actions passes an unset repository variable as an
// empty string, and Astro rejects '' as an invalid URL.
const SITE_URL = process.env.SITE_URL || 'https://example.com';

/**
 * Plausible analytics — cookieless, and only loaded when this is set. The
 * config runs before Astro reads .env, so pull it in explicitly here; the
 * layout reads the same value through import.meta.env.
 */
const { PUBLIC_PLAUSIBLE_DOMAIN } = loadEnv(
  process.env.NODE_ENV ?? 'production',
  process.cwd(),
  'PUBLIC_',
);
const PLAUSIBLE_ORIGIN = 'https://plausible.io';
const plausibleEnabled = Boolean(PUBLIC_PLAUSIBLE_DOMAIN);

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  trailingSlash: 'never',
  integrations: [mdx(), sitemap()],
  build: {
    // Inline small stylesheets to remove a render-blocking round trip.
    inlineStylesheets: 'auto',
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'viewport',
  },
  markdown: {
    // Shiki's inline styles are incompatible with the CSP. Prose here has no
    // code blocks; switch to 'prism' (class-based) if that changes.
    syntaxHighlight: false,
  },

  security: {
    // Astro generates script-src / style-src hashes for its own bundles; these
    // are the directives it does not manage.
    //
    // Two directives are deliberately absent:
    //   frame-ancestors          a <meta> CSP cannot express it, so
    //                            X-Frame-Options carries it in public/_headers
    //   upgrade-insecure-requests  every asset is same-origin and relative, and
    //                            HSTS already forces HTTPS in production. Keeping
    //                            it only broke `astro preview` in WebKit, which
    //                            upgrades http://localhost subresources and then
    //                            fails the TLS handshake.
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        `connect-src 'self'${plausibleEnabled ? ` ${PLAUSIBLE_ORIGIN}` : ''}`,
        "base-uri 'none'",
        "form-action 'none'",
        "object-src 'none'",
      ],
      scriptDirective: {
        // Astro hashes its own inline/bundled scripts; the analytics script
        // is the one external host, allowed only when analytics is on.
        resources: plausibleEnabled ? ["'self'", PLAUSIBLE_ORIGIN] : ["'self'"],
      },
    },
  },

  vite: {
    build: {
      // Deterministic asset names make the Cloudflare cache behave predictably.
      assetsInlineLimit: 2048,
    },
  },
});
