import { test, expect } from '@playwright/test'

test('menu, setup and race are playable with one input', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('RACERS').first()).toBeVisible()
  await page.getByRole('button', { name: /QUICK RACE/ }).click()
  await expect(page.getByText('QUICK RACE')).toBeVisible()
  await page.getByRole('button', { name: /START RACE/ }).click()
  await expect(page.getByText('GET READY')).toBeVisible()
  await page.locator('.stop-button:enabled').waitFor()
  const distance = async () =>
    Number(await page.locator('.race-screen').getAttribute('data-metres'))
  const d = await distance()
  await expect.poll(distance).toBeGreaterThan(d + 1)
  if (test.info().project.name === 'desktop') await page.keyboard.press('Space')
  else await page.locator('.stop-button').tap()
  await expect(page.locator('.power-tag')).toHaveText('LOCKED')
  const locked = await distance()
  await expect.poll(distance).toBeGreaterThan(locked + 1)
  await page.keyboard.press('Escape')
  await expect(page.locator('.pause')).toBeVisible()
  await page.getByText('RESUME').click()
  await expect.poll(distance).toBeGreaterThan(locked + 4)
})

test('garage and settings survive reload', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'GARAGE' }).click()
  await expect(page.getByText('GARAGE').first()).toBeVisible()
  await page.getByRole('button', { name: /BACK/ }).click()
  await page.getByRole('button', { name: 'SETTINGS' }).click()
  await page.locator('label.toggle').filter({ hasText: 'FPS COUNTER' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'SETTINGS' }).click()
  await expect(
    page
      .locator('label.toggle')
      .filter({ hasText: 'FPS COUNTER' })
      .locator('input'),
  ).toBeChecked()
})
