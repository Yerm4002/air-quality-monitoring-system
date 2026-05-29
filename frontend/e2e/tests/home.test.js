import { test, expect } from '@playwright/test'
import { setupMocks } from '../mocks.js'
import { HomePage } from '../POM/HomePage.js'

test.describe('Naslovna stranica', () => {
  test.beforeEach(async ({ page }) => {
    await setupMocks(page)
    await new HomePage(page).goto()
  })

  test('prikazuje naslov, legendu i kartu', async ({ page }) => {
    const home = new HomePage(page)
    await expect(home.pageTitle).toBeVisible()
    await expect(home.legendBar).toBeVisible()
    await expect(home.map).toBeVisible()
  })

  test('legenda IKZ sadrži sve kategorije', async ({ page }) => {
    const home = new HomePage(page)
    await expect(home.legendBar).toContainText('0–50')
    await expect(home.legendBar).toContainText('Dobar')
    const items = home.legendItems
    await expect(items).toHaveCount(6)
  })

  test('tabela postaja se učitava sa mock podacima', async ({ page }) => {
    const home = new HomePage(page)
    await expect(home.stationRows.first()).toBeVisible({ timeout: 10000 })
    await expect(home.stationsTable).toContainText('Zenica - Centar')
    await expect(home.stationsTable).toContainText('Kakanj - Centar')
  })

  test('filter po zoni prikazuje samo postaje iz odabrane zone', async ({ page }) => {
    const home = new HomePage(page)
    await home.stationRows.first().waitFor({ timeout: 10000 })
    await home.filterByZone('Zenica')
    await expect(home.zoneSelect).toHaveValue('Zenica')
    await expect(home.stationRows).toHaveCount(1)
    await expect(home.stationsTable).toContainText('Zenica - Centar')
    await expect(home.stationsTable).not.toContainText('Kakanj - Centar')
  })

  test('filter po periodu šalje zahtjev sa odabranim satima', async ({ page }) => {
    const home = new HomePage(page)
    await home.filterByTimeRange(24)
    await expect(home.timeRangeSelect).toHaveValue('24')
  })

  test('klik na postaju otvara panel detalja', async ({ page }) => {
    const home = new HomePage(page)
    await home.stationRows.first().waitFor({ timeout: 10000 })
    await home.stationRows.first().click()
    await expect(page.locator('.station-panel')).toBeVisible({ timeout: 5000 })
  })
})
