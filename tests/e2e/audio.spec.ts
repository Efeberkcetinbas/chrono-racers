import { test, expect } from '@playwright/test'
test('V1 save, isolated lab, audio levels, voice cleanup and pause', async ({
  page,
}, info) => {
  test.setTimeout(100000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    const w = window as any
    if (!localStorage.getItem('chrono-racers-profile-v1'))
      localStorage.setItem(
        'chrono-racers-profile-v1',
        JSON.stringify({
          version: 1,
          state: {
            profile: {
              version: 1,
              coins: 1456,
              ownedVehicles: ['rookie', 'storm'],
              selectedVehicle: 'storm',
              upgrades: { storm: { engine: 3 } },
              career: { unlockedLeague: 1 },
              settings: { master: 0.4 },
            },
          },
        }),
      )
    if (typeof AudioContext === 'undefined') return
    const proto = AudioContext.prototype,
      create = proto.createAnalyser,
      source = proto.createBufferSource,
      gain = proto.createGain
    w.channels = []
    w.count = 0
    w.peak = 0
    w.max = 0
    proto.createGain = function () {
      const g = gain.call(this)
      w.channels.push(g)
      return g
    }
    proto.createBufferSource = function () {
      const s = source.call(this)
      w.max = Math.max(w.max, ++w.count)
      s.addEventListener('ended', () => w.count--)
      return s
    }
    proto.createAnalyser = function () {
      const a = create.call(this),
        data = new Float32Array(a.fftSize)
      w.ctx = this
      setInterval(() => {
        a.getFloatTimeDomainData(data)
        for (const x of data) w.peak = Math.max(w.peak, Math.abs(x))
      }, 12)
      return a
    }
  })
  await page.goto('/')
  await page.getByText('GARAGE', { exact: true }).click()
  await expect(page.locator('.coin')).toContainText(/1.456/)
  await expect(
    page.getByRole('heading', { name: 'STORM', exact: true }),
  ).toHaveText('STORM')
  await page.goto('/?lab')
  await page.getByText('SETTINGS', { exact: true }).click()
  await expect(page.locator('.coin')).toContainText('500')
  const btn = (name: string) =>
    page.locator('.lab').getByRole('button', { name, exact: true }).last()
  await btn('perfect').click()
  if (!(await page.evaluate(() => typeof AudioContext !== 'undefined'))) {
    info.annotations.push({
      type: 'fallback',
      description: 'Web Audio unavailable. Verifying silent gameplay.',
    })
    await page.getByRole('button', { name: /BACK/ }).click()
    await page.locator('.mega').click()
    await page.locator('.start').click()
    await page.locator('.stop-button:enabled').click()
    await expect(page.locator('.stop-button')).toBeDisabled()
    expect(errors).toEqual([])
    return
  }
  const gains = await page.evaluate(() =>
    (window as any).channels
      .slice(1, 7)
      .map((g: GainNode) => +g.gain.value.toFixed(2)),
  )
  expect(gains).toEqual([0.65, 0.3, 0.35, 0.55, 0.3, 0.2])
  for (const name of [
    'rookie',
    'storm',
    'bull',
    'apex',
    'phantom-gt',
    'nova-x',
    'RACE',
    'HIGH',
    'FINAL',
    'VICTORY',
    'GARAGE',
    'MENU',
  ])
    await btn(name).click()
  await page
    .locator('.lab>div')
    .nth(4)
    .locator('button')
    .evaluateAll((buttons) =>
      buttons.forEach((b) => (b as HTMLElement).click()),
    )
  await btn('Engine off').click()
  const voices = () => page.evaluate(() => (window as any).count)
  await expect.poll(voices).toBe(1)
  const levels = await page.evaluate(() => ({
    peak: (window as any).peak,
    max: (window as any).max,
  }))
  console.log('Web Audio probe', levels)
  expect(levels.peak).toBeGreaterThan(0.001)
  expect(levels.peak).toBeLessThan(0.99)
  expect(levels.max).toBeLessThanOrEqual(16)
  await page.getByRole('button', { name: /BACK/ }).click()
  for (let i = 0; i < 3; i++) {
    await page.locator('.mega').click()
    await page.locator('.start').click()
    await page.locator('.rpm').waitFor()
    await page.keyboard.press('Escape')
    const state = () => page.evaluate(() => (window as any).ctx.state)
    await expect.poll(state).toBe('suspended')
    await page.keyboard.press('Escape')
    await expect.poll(state).toBe('running')
    await page.getByLabel('Exit race').click()
    await expect.poll(voices).toBe(1)
  }
  expect(errors).toEqual([])
  await page.goto('/')
  await page.getByText('GARAGE', { exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'STORM', exact: true }),
  ).toHaveText('STORM')
})
