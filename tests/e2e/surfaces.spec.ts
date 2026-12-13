import { expect, test, type Page } from '@playwright/test'

const SAMPLE_SUMMARY = {
  overallMastery: 22.5,
  overallConfidence: 0.61,
  byGroup: {
    networking: { mastery: 0.7, confidence: 0.6, evidence: 2 },
  },
  bySubconcept: {
    'networking.latency-throughput': {
      mastery: 18,
      confidence: 0.55,
      ceiling: 1,
      asked: 2,
      insufficientEvidence: false,
    },
  },
  strengths: [],
  weaknesses: ['networking.latency-throughput'],
  insufficientEvidence: [],
  recommendations: [
    {
      subconceptId: 'networking.latency-throughput',
      title: 'Latency vs throughput',
      priority: 40,
      reason: 'Strengthen fundamentals before scaling topics.',
      mastery: 18,
      confidence: 0.55,
      dependsOn: [],
    },
  ],
}

async function seedCompletedHistory(page: Page) {
  await page.addInitScript((summary) => {
    const entry = {
      id: 'e2e-history-1',
      mode: 'quick',
      targetLevel: 'senior',
      completedAt: new Date().toISOString(),
      overallMastery: summary.overallMastery,
      overallConfidence: summary.overallConfidence,
      summary,
      scoringMode: 'local-demo',
    }
    localStorage.setItem('sda.localHistory', JSON.stringify([entry]))
  }, SAMPLE_SUMMARY)
}

test('privacy notice is reachable', async ({ page }) => {
  await page.goto('/privacy')
  await expect(page.getByRole('heading', { name: 'Privacy notice' })).toBeVisible()
  await expect(page.getByText(/Answer keys/i)).toBeVisible()
})

test('auth page explains backend requirement without env', async ({ page }) => {
  await page.goto('/auth')
  await expect(page.getByRole('heading', { name: 'Account' })).toBeVisible()
  await page.getByLabel('Email').fill('e2e@example.com')
  await page.getByLabel('Password').fill('password12')
  await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText(/Backend not configured/i)).toBeVisible()
})

test('history lists seeded completion and opens results', async ({ page }) => {
  await seedCompletedHistory(page)
  await page.goto('/history')
  await expect(page.getByRole('heading', { name: 'History' })).toBeVisible()
  await expect(page.getByText(/quick · senior/i)).toBeVisible()
  await page.getByRole('link', { name: 'Results' }).click()
  await expect(page.getByRole('heading', { name: 'Results', exact: true })).toBeVisible()
  await expect(page.getByText(/Overall mastery/i)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'What drove these scores' })).toBeVisible()
})

test('study guide loads recommendations and exports markdown', async ({ page }) => {
  await seedCompletedHistory(page)
  await page.goto('/study-guide')
  await expect(page.getByRole('heading', { name: 'Study guide' })).toBeVisible()
  await expect(page.getByText('Latency vs throughput')).toBeVisible()

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export Markdown' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/study-guide\.md/)
})

test('landing is usable on a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'System Design Assessment' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Start assessment/i })).toBeVisible()
})
