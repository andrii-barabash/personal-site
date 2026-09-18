// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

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

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  trailingSlash: 'never',
  integrations: [sitemap()],
  build: {
    // Inline small stylesheets to remove a render-blocking round trip.
    inlineStylesheets: 'auto',
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'viewport',
  },
  markdown: {
    // No Markdown content here, and Shiki's inline styles trip the CSP warning.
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
        "connect-src 'self'",
        "base-uri 'none'",
        "form-action 'none'",
        "object-src 'none'",
      ],
    },
  },

  vite: {
    build: {
      // Deterministic asset names make the Cloudflare cache behave predictably.
      assetsInlineLimit: 2048,
    },
  },
});
