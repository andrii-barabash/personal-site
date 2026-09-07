import { describe, expect, it } from 'vitest';
import { profile, siteTitle } from '../../src/data/profile';

describe('profile content', () => {
  it('parses against the schema at import time', () => {
    // Importing the module already ran profileSchema.parse(). Reaching this
    // line at all means the content is structurally valid.
    expect(profile.name).not.toHaveLength(0);
  });

  it('derives a site title', () => {
    expect(siteTitle).toContain(profile.name);
  });

  it('keeps the meta description inside what search engines display', () => {
    expect(profile.seo.description.length).toBeGreaterThanOrEqual(50);
    expect(profile.seo.description.length).toBeLessThanOrEqual(160);
  });

  it('lists experience newest first', () => {
    const starts = profile.experience.map((role) => role.start);
    const sorted = [...starts].sort().reverse();
    expect(starts).toEqual(sorted);
  });

  it('has no duplicate outbound links', () => {
    const hrefs = profile.links.map((link) => link.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it('uses a timezone the runtime actually knows', () => {
    expect(() =>
      new Intl.DateTimeFormat('en-GB', { timeZone: profile.timezone }).format(new Date()),
    ).not.toThrow();
  });
});
