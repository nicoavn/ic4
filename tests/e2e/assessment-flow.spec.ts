import { expect, test } from '@playwright/test'

test.describe('assessment setup and run (local demo)', () => {
  test('setup defaults and starts a custom one-group attempt', async ({ page }) => {
    await page.goto('/assessment')
    await expect(page.getByRole('heading', { name: 'Assessment setup' })).toBeVisible()
    await expect(page.getByText(/Backend:/)).toBeVisible()

    await page.getByRole('button', { name: 'Custom' }).click()
    await page.getByRole('checkbox', { name: 'Networking' }).check()
    await page.getByRole('button', { name: 'Begin assessment' }).click()

    await expect(page).toHaveURL(/\/assessment\/run/)
    await expect(page.getByRole('button', { name: 'Submit answer' })).toBeVisible()
    await expect(page.getByRole('progressbar', { name: 'Topics completed' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    )
    await expect(page.getByText(/0 of \d+ topics complete · Question 1 · 0 answers recorded/i)).toBeVisible()
  })

  test('records an answer and shows mid-flow feedback', async ({ page }) => {
    await page.goto('/assessment')
    await page.getByRole('button', { name: 'Custom' }).click()
    await page.getByRole('checkbox', { name: 'Caching' }).check()
    await page.getByRole('button', { name: 'Begin assessment' }).click()
    await expect(page).toHaveURL(/\/assessment\/run/)

    // Prefer a single-select style option button (A./B./…)
    const option = page.locator('button', { hasText: /^[A-D]\./ }).first()
    if (await option.count()) {
      await option.click()
    } else {
      // ranking: leave default order
      await expect(page.getByText(/ranking/i)).toBeVisible()
    }
    await page.getByRole('button', { name: 'Submit answer' }).click()

    await expect(page.getByText(/Last answer (recorded|scored)/i)).toBeVisible({ timeout: 10_000 })
    await expect(page.getByText(/1 answer recorded/i)).toBeVisible()
    await expect(page.getByText(/0 of \d+ topics complete · Question 2/i)).toBeVisible()
    await expect(page.getByRole('progressbar', { name: 'Topics completed' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    )
  })

  test('exit returns to setup and offers resume', async ({ page }) => {
    await page.goto('/assessment')
    await page.getByRole('button', { name: 'Custom' }).click()
    await page.getByRole('checkbox', { name: 'Security' }).check()
    await page.getByRole('button', { name: 'Begin assessment' }).click()
    await expect(page).toHaveURL(/\/assessment\/run/)

    await page.getByRole('button', { name: 'Exit' }).click()
    await expect(page).toHaveURL(/\/assessment$/)
    await expect(page.getByText(/in-progress attempt/i)).toBeVisible()
    await page.getByRole('button', { name: 'Resume' }).click()
    await expect(page).toHaveURL(/\/assessment\/run/)
  })
})
