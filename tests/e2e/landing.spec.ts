import { expect, test } from '@playwright/test'

test('landing page shows brand and CTA', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'System Design Assessment' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Start assessment/i })).toBeVisible()
})
