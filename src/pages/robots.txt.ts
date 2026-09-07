import type { APIRoute } from 'astro';

/**
 * Generated rather than checked in, so the sitemap URL follows `site` in
 * astro.config.mjs instead of drifting out of sync with it.
 */
export const GET: APIRoute = ({ site }) =>
  new Response(
    [
      'User-agent: *',
      'Allow: /',
      '',
      `Sitemap: ${new URL('sitemap-index.xml', site).href}`,
      '',
    ].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
