import { test as base, expect } from '@playwright/test';

const IGNORED_ERRORS = [/ResizeObserver loop/];

/**
 * Shared E2E fixture adapted from Frappe LMS: fails any test if uncaught page
 * errors or console errors/warnings occur during navigation or interactions.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    const pageErrors: string[] = [];
    const consoleIssues: string[] = [];

    page.on('pageerror', (error) => {
      if (IGNORED_ERRORS.some((pattern) => pattern.test(error.message))) {
        return;
      }
      pageErrors.push(error.message);
    });

    page.on('console', (message) => {
      const type = message.type();
      if (type !== 'error' && type !== 'warning') {
        return;
      }
      const text = message.text();
      if (IGNORED_ERRORS.some((pattern) => pattern.test(text))) {
        return;
      }
      consoleIssues.push(`[${type}] ${text}`);
    });

    await use(page);

    expect(pageErrors, `Uncaught page errors: ${pageErrors.join('; ')}`).toEqual([]);
    expect(consoleIssues, `Console errors or warnings: ${consoleIssues.join('; ')}`).toEqual([]);
  },
});

export { expect };
