import { test, expect } from './fixtures';
import { ADMIN_BASE_URL, WEB_BASE_URL } from './playwright.config';

test.describe('Wave 0 shell smoke checks', () => {
  test('student portal routes render without runtime errors', async ({ page }) => {
    for (const route of ['/', '/courses', '/exams', '/support', '/login']) {
      const response = await page.goto(`${WEB_BASE_URL}${route}`);
      expect(response?.status()).toBe(200);
      await expect(page.locator('main')).toBeVisible();
    }
  });

  test('admin portal shell renders without runtime errors', async ({ page }) => {
    const response = await page.goto(ADMIN_BASE_URL);
    expect(response?.status()).toBe(200);
    await expect(page.locator('main')).toBeVisible();
  });

  test('protected stub path redirects unauthenticated visitor to /login', async ({ page }) => {
    await page.goto(`${WEB_BASE_URL}/account/devices`);
    await expect(page).toHaveURL(/\/login\?next=%2Faccount%2Fdevices/);
  });
});
