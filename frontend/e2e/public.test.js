import { test, expect } from '@playwright/test'
import { setupMocks } from './mocks.js'

// ── Naslovna ──────────────────────────────────────────────────────────────────

test.describe('Naslovna stranica', () => {
  test.beforeEach(async ({ page }) => {
    await setupMocks(page)
    await page.goto('/')
  })

  test('prikazuje naslov i legendu IKZ', async ({ page }) => {
    await expect(page.locator('.page-title').first()).toBeVisible()
    await expect(page.locator('.legend-bar')).toBeVisible()
    await expect(page.locator('.legend-bar')).toContainText('0–50')
    await expect(page.locator('.legend-bar')).toContainText('Dobar')
  })

  test('prikazuje kartu i listu postaja', async ({ page }) => {
    await expect(page.locator('.leaflet-container')).toBeVisible()
    await expect(page.locator('.station-row').first()).toBeVisible()
  })

  test('filter po zoni radi', async ({ page }) => {
    const select = page.locator('#zone-select')
    await select.selectOption('Zenica')
    await expect(select).toHaveValue('Zenica')
  })

  test('filter po periodu radi', async ({ page }) => {
    const select = page.locator('#time-select')
    await select.selectOption('24')
    await expect(select).toHaveValue('24')
  })
})

// ── Podaci ────────────────────────────────────────────────────────────────────

test.describe('Podaci stranica', () => {
  test.beforeEach(async ({ page }) => {
    await setupMocks(page)
    await page.goto('/#/podaci')
  })

  test('prikazuje filtere i tabove za period', async ({ page }) => {
    await expect(page.locator('.view-tabs')).toBeVisible()
    await expect(page.locator('.view-tab', { hasText: 'Satni' })).toBeVisible()
    await expect(page.locator('.view-tab', { hasText: 'Dnevni' })).toBeVisible()
    await expect(page.locator('.view-tab', { hasText: 'Mjesečni' })).toBeVisible()
    await expect(page.locator('.view-tab', { hasText: 'Godišnji' })).toBeVisible()
  })

  test('satni prikaz učitava graf i tabelu', async ({ page }) => {
    await expect(page.locator('.chart-card')).toBeVisible({ timeout: 10000 })
    await expect(page.locator('.stations-table')).toBeVisible()
    await expect(page.locator('th', { hasText: 'IKZ kategorija' })).toBeVisible()
  })

  test('dnevni prikaz prikazuje IKZ badge i boje po mjesecu', async ({ page }) => {
    await page.locator('.view-tab', { hasText: 'Dnevni' }).click()
    await expect(page.locator('.ikz-badge').first()).toBeVisible({ timeout: 10000 })
    await expect(page.locator('.stations-table')).toBeVisible()
  })

  test('dnevni prikaz prikazuje max 30 redova', async ({ page }) => {
    await page.locator('.view-tab', { hasText: 'Dnevni' }).click()
    await page.waitForSelector('.stations-table tbody tr', { timeout: 10000 })
    const rows = await page.locator('.stations-table tbody tr').count()
    expect(rows).toBeLessThanOrEqual(30)
  })

  test('mjesečni prikaz se učitava', async ({ page }) => {
    await page.locator('.view-tab', { hasText: 'Mjesečni' }).click()
    await expect(page.locator('.stations-table')).toBeVisible({ timeout: 10000 })
  })

  test('godišnji prikaz se učitava', async ({ page }) => {
    await page.locator('.view-tab', { hasText: 'Godišnji' }).click()
    await expect(page.locator('.stations-table')).toBeVisible({ timeout: 10000 })
  })
})

// ── Obavijesti ────────────────────────────────────────────────────────────────

test.describe('Obavijesti stranica', () => {
  test.beforeEach(async ({ page }) => {
    await setupMocks(page)
    await page.goto('/#/obavijesti')
  })

  test('prikazuje listu upozorenja', async ({ page }) => {
    await expect(page.locator('.alert-card').first()).toBeVisible({ timeout: 10000 })
  })

  test('prikazuje samo obavijesti unutar 7 dana', async ({ page }) => {
    await page.waitForSelector('.alert-card', { timeout: 10000 })
    const cards = await page.locator('.alert-card').count()
    expect(cards).toBeGreaterThan(0)
    // stara upozorenja ne smiju biti prisutna
    const allText = await page.locator('.alerts-grouped').innerText()
    expect(allText).not.toContain('2024')
  })

  test('zaokružuje brojeve u poruci na 2 decimale', async ({ page }) => {
    await page.waitForSelector('.alert-message', { timeout: 10000 })
    const messages = await page.locator('.alert-message').allInnerTexts()
    for (const msg of messages) {
      // nijedan broj ne smije imati više od 2 decimale
      expect(msg).not.toMatch(/\d+\.\d{3,}/)
    }
  })

  test('filteri rade', async ({ page }) => {
    await page.locator('select').first().selectOption('active')
    await expect(page.locator('.alert-resolved-tag')).toHaveCount(0)
  })

  test('forma za pretplatu se otvara', async ({ page }) => {
    await page.locator('.subscribe-toggle-btn').click()
    await expect(page.locator('.subscribe-box')).toBeVisible()
    await expect(page.locator('input[type="email"]')).toBeVisible()
  })
})

// ── Dokumenti ─────────────────────────────────────────────────────────────────

test.describe('Dokumenti stranica', () => {
  test.beforeEach(async ({ page }) => {
    await setupMocks(page)
    await page.goto('/#/dokumenti')
  })

  test('prikazuje listu dokumenata', async ({ page }) => {
    await expect(page.locator('.doc-item').first()).toBeVisible({ timeout: 10000 })
  })

  test('prikazuje ikone i dugme za preuzimanje', async ({ page }) => {
    await expect(page.locator('.doc-icon').first()).toBeVisible()
    await expect(page.locator('.download-btn').first()).toBeVisible()
    await expect(page.locator('.download-btn').first()).toContainText('Preuzmi')
  })

  test('kategorijski filteri rade', async ({ page }) => {
    await page.locator('.cat-tab', { hasText: 'Godišnji izvještaji' }).click()
    await expect(page.locator('.cat-tab--active')).toContainText('Godišnji izvještaji')
  })

  test('pretraga po naslovu radi', async ({ page }) => {
    await page.waitForSelector('.doc-item', { timeout: 10000 })
    await page.locator('.doc-search').fill('Godišnji')
    await expect(page.locator('.doc-item')).toHaveCount(1)
  })
})

// ── Navigacija ────────────────────────────────────────────────────────────────

test.describe('Navigacija', () => {
  test.beforeEach(async ({ page }) => {
    await setupMocks(page)
  })

  test('navbar je vidljiv na svim stranicama', async ({ page }) => {
    for (const route of ['/', '/#/podaci', '/#/obavijesti', '/#/dokumenti']) {
      await page.goto(route)
      await expect(page.locator('.navbar, nav').first()).toBeVisible()
    }
  })

  test('navigacija između stranica radi', async ({ page }) => {
    await page.goto('/')
    await page.locator('a[href="#/podaci"], button', { hasText: 'Podaci' }).first().click()
    await expect(page).toHaveURL(/podaci/)
  })
})
