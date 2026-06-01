import { test, expect } from '@playwright/test'
import { setupMocks } from '../mocks.js'
import { DataPage } from '../POM/DataPage.js'

test.describe('Podaci stranica', () => {
  test.beforeEach(async ({ page }) => {
    await setupMocks(page)
    await new DataPage(page).goto()
  })

  test('prikazuje sva 4 taba i selekcije', async ({ page }) => {
    const data = new DataPage(page)
    await expect(data.viewTabs).toBeVisible()
    await expect(data.tabSatni).toBeVisible()
    await expect(data.tabDnevni).toBeVisible()
    await expect(data.tabMjesecni).toBeVisible()
    await expect(data.tabGodisnji).toBeVisible()
    await expect(data.stationSelect).toBeVisible()
    await expect(data.pollutantSelect).toBeVisible()
  })

  test('satni tab je aktivan po defaultu i prikazuje graf i tabelu', async ({ page }) => {
    const data = new DataPage(page)
    await expect(data.activeTab).toContainText('Satni')
    await expect(data.chartCards.first()).toBeVisible({ timeout: 10000 })
    await expect(data.dataTable).toBeVisible()
    await expect(page.locator('th', { hasText: 'IKZ kategorija' })).toBeVisible()
  })

  test('prebacivanje na dnevni tab prikazuje IKZ badge', async ({ page }) => {
    const data = new DataPage(page)
    await data.selectTab('Dnevni')
    await expect(data.activeTab).toContainText('Dnevni')
    await expect(data.dataTable).toBeVisible({ timeout: 10000 })
    await expect(page.locator('.ikz-badge').first()).toBeVisible()
  })

  test('prebacivanje na mjesečni tab prikazuje tabelu i stat kartice', async ({ page }) => {
    const data = new DataPage(page)
    await data.selectTab('Mjesečni')
    await expect(data.activeTab).toContainText('Mjesečni')
    await expect(data.dataTable).toBeVisible({ timeout: 10000 })
    await expect(data.statCards.first()).toBeVisible()
  })

  test('prebacivanje na godišnji tab prikazuje kolonu Broj mjeseci', async ({ page }) => {
    const data = new DataPage(page)
    await data.selectTab('Godišnji')
    await expect(data.activeTab).toContainText('Godišnji')
    await expect(data.dataTable).toBeVisible({ timeout: 10000 })
    await expect(page.locator('th', { hasText: 'Broj mjeseci' })).toBeVisible()
  })

  test('odabir zagađivača PM2.5 osvježava prikaz', async ({ page }) => {
    const data = new DataPage(page)
    await data.selectPollutant('pm25')
    await expect(data.pollutantSelect).toHaveValue('pm25')
    await expect(data.dataTable).toBeVisible({ timeout: 10000 })
  })

  test('select postaje sadrži mock postaje', async ({ page }) => {
    const data = new DataPage(page)
    await expect(data.stationSelect).toContainText('Zenica - Centar')
  })
})
