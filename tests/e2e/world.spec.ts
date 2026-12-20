import { test, expect } from '@playwright/test'

test('all world circuits and fixed weather are selectable by touch or mouse', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: /QUICK RACE/ }).click()
  await expect(page.locator('.track-card')).toHaveCount(10)
  const stadium = page.getByRole('button', { name: /GRAND PRIX STADIUM/ })
  if (test.info().project.name === 'desktop') await stadium.click()
  else await stadium.tap()
  await expect(stadium).toHaveAttribute('aria-pressed', 'true')
  await page.getByLabel('Weather', { exact: true }).selectOption('snow')
  await page.reload()
  await page.getByRole('button', { name: /QUICK RACE/ }).click()
  await expect(stadium).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel('Weather', { exact: true })).toHaveValue('snow')
  await page.locator('.start').click()
  await expect(page.locator('.ribbon')).toContainText('GRAND PRIX STADIUM')
  await expect(page.locator('.weather-readout')).toHaveText('Snow')
  await page.locator('.stop-button:enabled').waitFor()
  await page.locator('.stop-button').click()
  await expect(page.locator('.power-tag')).toHaveText('LOCKED')
})
