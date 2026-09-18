import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

test.describe('home page', () => {
  test('renders the sections in order with one h1', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toContainText('Product manager');
    await expect(page).toHaveTitle(/Product Manager, Institutional Finance/);

    const description = page.locator('meta[name="description"]');
    await expect(description).toHaveAttribute('content', /.{50,160}/);

    // Section order is part of the spec.
    const ids = await page
      .locator('main section[id], footer[id]')
      .evaluateAll((nodes) => nodes.map((node) => node.id));
    expect(ids).toEqual(['focus', 'work', 'about', 'contact']);
  });

  test('has four stats and three focus areas', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.stat')).toHaveCount(4);
    await expect(page.locator('#focus h3')).toHaveCount(3);
  });

  test('lists featured projects newest first, each linking to its page', async ({
    page,
  }) => {
    await page.goto('/');
    const rows = page.locator('#work ol li a');
    await expect(rows).toHaveCount(4);
    await expect(rows.first()).toHaveAttribute(
      'href',
      '/work/unified-index-lifecycle-platform',
    );

    const years = await page
      .locator('#work ol li dd:nth-of-type(2)')
      .evaluateAll((nodes) => nodes.map((n) => parseInt(n.textContent ?? '0', 10)));
    expect(years).toEqual([...years].sort((a, b) => b - a));
  });

  test('hides the writing section when there are no posts', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#writing')).toHaveCount(0);
    // The nav still offers Writing, pointing at the index page. A plain locator
    // rather than a role query: on mobile the link sits in the closed menu.
    await expect(page.locator('nav a', { hasText: 'Writing' })).toHaveAttribute(
      'href',
      '/writing',
    );
  });

  test('ships Person JSON-LD with employer and locality', async ({ page }) => {
    await page.goto('/');
    const json = await page.locator('script[type="application/ld+json"]').textContent();
    const data = JSON.parse(json ?? '{}');
    expect(data['@type']).toBe('Person');
    expect(data.worksFor?.name).toBe('S&P Dow Jones Indices');
    expect(data.address?.addressLocality).toBe('New York');
    expect(data.sameAs?.length).toBeGreaterThan(0);
  });

  test('ships a content security policy', async ({ page }) => {
    await page.goto('/');
    const csp = page.locator('meta[http-equiv="content-security-policy"]');
    await expect(csp).toHaveAttribute('content', /default-src 'self'/);
  });

  test('logs nothing to the console', async ({ page }) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        problems.push(`${message.type()}: ${message.text()}`);
      }
    });
    page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    expect(problems).toEqual([]);
  });

  test('has no detectable accessibility violations', async ({ page }) => {
    await page.goto('/');
    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe('navigation', () => {
  test('primary links are reachable', async ({ page, isMobile }) => {
    await page.goto('/');
    if (isMobile) {
      await page.getByRole('group').locator('summary').click();
    }
    for (const name of ['Work', 'About', 'Contact']) {
      await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
    }
  });

  test('every nav target exists', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page
      .locator('nav a')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('href') ?? ''));
    for (const href of hrefs) {
      if (href.startsWith('#')) {
        await expect(page.locator(href)).toHaveCount(1);
      } else {
        const response = await page.request.get(href);
        expect(response.ok(), href).toBe(true);
      }
    }
  });
});

test.describe('work', () => {
  test('/work lists every project', async ({ page }) => {
    await page.goto('/work');
    await expect(page.locator('h1')).toHaveText('All projects');
    await expect(page.locator('ol li a')).toHaveCount(4);
  });

  test('a project page renders its MDX body', async ({ page }) => {
    await page.goto('/work/normalization-layer');
    await expect(page.locator('h1')).toHaveText('The Normalization Layer');
    await expect(page.locator('.prose h2').first()).toBeVisible();
    // Ongoing work renders an open-ended year.
    await expect(page.locator('.entry__meta')).toContainText('2025–');
  });

  test('project pages pass the accessibility scan', async ({ page }) => {
    await page.goto('/work/normalization-layer');
    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe('writing', () => {
  test('/writing shows an empty state rather than nothing', async ({ page }) => {
    await page.goto('/writing');
    await expect(page.getByText('Nothing published yet.')).toBeVisible();
  });

  test('drafts are never built', async ({ page }) => {
    const response = await page.request.get('/writing/_template');
    expect(response.status()).toBe(404);
  });
});

test.describe('theme', () => {
  test('toggles and survives a reload', async ({ page, isMobile }) => {
    await page.goto('/');
    if (isMobile) await page.getByRole('group').locator('summary').click();

    const toggle = page.getByRole('button', { name: /toggle light and dark theme/i });
    const before = await page.locator('html').getAttribute('data-theme');

    await toggle.click();
    const after = await page.locator('html').getAttribute('data-theme');
    expect(after).not.toBe(before);

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', after!);
  });
});

test.describe('404', () => {
  test('serves the not-found page', async ({ page }) => {
    await page.goto('/no-such-page-exists');
    await expect(page.getByText('Error 404')).toBeVisible();
  });
});
