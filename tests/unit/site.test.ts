import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import site from '../../content/site';

describe('site config', () => {
  it('parses against the schema at import time', () => {
    // Importing ran schema.parse(). Reaching here means the content is valid.
    expect(site.name).not.toHaveLength(0);
  });

  it('keeps the meta description inside what search engines display', () => {
    expect(site.seo.description.length).toBeGreaterThanOrEqual(50);
    expect(site.seo.description.length).toBeLessThanOrEqual(160);
  });

  it('has exactly four stats and three focus areas, as the layout expects', () => {
    expect(site.stats).toHaveLength(4);
    expect(site.focus).toHaveLength(3);
  });

  it('has no duplicate contact links', () => {
    const hrefs = site.contact.links.map((link) => link.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it('points at files that actually exist in public/', () => {
    expect(existsSync(`public${site.about.portrait.src}`)).toBe(true);
    if (site.contact.resume)
      expect(existsSync(`public${site.contact.resume}`)).toBe(true);
  });

  it('includes the employer in the hero, as decided', () => {
    expect(site.hero.subhead).toContain(site.employer.name);
  });
});
