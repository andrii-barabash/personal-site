import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('home page', () => {
  test('renders the name, the sections and the metadata', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('h1')).toBeVisible();
    await expect(page).toHaveTitle(/.+/);

    const description = page.locator('meta[name="description"]');
    await expect(description).toHaveAttribute('content', /.{50,160}/);

    for (const id of ['about', 'focus', 'experience', 'elsewhere', 'contact']) {
      await expect(page.locator(`#${id}`)).toBeAttached();
    }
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
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(results.violations).toEqual([]);
  });
});

test.describe('theme', () => {
  test('toggles and survives a reload', async ({ page }) => {
    await page.goto('/');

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
