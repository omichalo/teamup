import { test as base, expect } from "@playwright/test";

export const test = base.extend({
  page: async ({ page }, provide) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("teamup_analytics_consent", "denied");
    });
    await provide(page);
  },
});

export { expect };
