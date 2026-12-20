import { expect, test } from '@playwright/test'

test('garage preview, purchase, custom finish and reloaded race', async ({
  page,
}) => {
  test.setTimeout(65000)
  const issues: string[] = []
  page.on('pageerror', (e) => issues.push(e.message))
  await page.goto('/?lab')
  await page.evaluate(() =>
    localStorage.setItem(
      'chrono-racers-lab-11',
      JSON.stringify({
        version: 1,
        state: {
          profile: {
            coins: 9000,
            ownedVehicles: ['rookie', 'bull'],
            selectedVehicle: 'bull',
            upgrades: { bull: { engine: 4 } },
            settings: { engine: 0.39 },
          },
        },
      }),
    ),
  )
  await page.reload()
  const click = (name: string) =>
    page
      .getByRole('button', { name: new RegExp('^' + name + '$', 'i') })
      .click()
  await click('GARAGE')
  await expect(page.locator('.collection nav button')).toHaveCount(20)
  await page.getByLabel('Vehicle class').selectOption('Formula')
  await expect(page.locator('.collection nav button')).toHaveCount(5)
  await page.locator('[data-id=vortex-gp]').click()
  await expect(page.locator('.gname')).toContainText('VORTEX GP')
  await page.locator('.listen').click()
  await expect(page.locator('.listen')).toHaveAttribute('aria-pressed', 'true')
  await click('Design')
  await click('primary #ff384b')
  await click('secondary #13dfa0')
  await click('rim #ffdb30')
  await page.getByLabel('Race number').fill('97')
  await page.getByLabel('finish', { exact: true }).selectOption('Matte')
  await page.getByLabel('livery', { exact: true }).selectOption('Retro')
  await page.getByLabel('wheels', { exact: true }).selectOption('Mesh')
  const state = () =>
    page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('chrono-racers-lab-11')!).state.profile,
    )
  expect((await state()).cosmetics['vortex-gp']).toBeUndefined()
  await page.locator('.gbuy button').click()
  await click('SELECT VEHICLE')
  await click('Effects')
  await page.getByLabel('nitro', { exact: true }).selectOption('Purple Plasma')
  await page.getByLabel('trail', { exact: true }).selectOption('Digital Trail')
  await page
    .getByLabel('victory', { exact: true })
    .selectOption('Gold Particles')
  await click('Tuning')
  await page.locator('.upgrade button').first().click()
  const profile = await state()
  expect(profile.coins).toBe(2500)
  expect(profile.upgrades.bull.engine).toBe(4)
  expect(profile.upgrades['vortex-gp'].engine).toBe(2)
  expect(profile.settings.engine).toBe(0.39)
  const expected = {
    number: 97,
    primary: '#ff384b',
    secondary: '#13dfa0',
    rim: '#ffdb30',
    finish: 'Matte',
    livery: 'Retro',
    wheels: 'Mesh',
    nitro: 'Purple Plasma',
    trail: 'Digital Trail',
    victory: 'Gold Particles',
  }
  expect(profile.cosmetics['vortex-gp']).toEqual(expected)
  await page.reload()
  await page.getByRole('button', { name: /QUICK RACE/ }).click()
  await page.locator('.start').click()
  await page.locator('.race-screen canvas').waitFor()
  await expect
    .poll(() => page.evaluate(() => window.labRace?.player.cosmetics))
    .toEqual(expected)
  expect(issues).toEqual([])
})
