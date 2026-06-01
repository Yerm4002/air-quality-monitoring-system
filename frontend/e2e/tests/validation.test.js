import { test, expect } from '@playwright/test'
import { AdminDashboard } from '../POM/AdminDashboard.js'
import { ValidationPage } from '../POM/ValidationPage.js'

const MOCK_PENDING = {
  measurements: [
    { measurement_id: 1, value: '45.2', timestamp: new Date().toISOString(),                    validation_status: 'pending',  stations: { station_name: 'Zenica - Centar' }, pollutants: { name: 'PM10',  unit: 'µg/m³' } },
    { measurement_id: 2, value: '22.1', timestamp: new Date(Date.now() - 3600000).toISOString(), validation_status: 'pending',  stations: { station_name: 'Kakanj - Centar' }, pollutants: { name: 'PM2.5', unit: 'µg/m³' } },
    { measurement_id: 3, value: '30.5', timestamp: new Date(Date.now() - 7200000).toISOString(), validation_status: 'accepted', stations: { station_name: 'Zenica - Centar' }, pollutants: { name: 'NO2',   unit: 'µg/m³' } },
  ],
}

async function setupAdminAuth(page) {
  await page.addInitScript(() => {
    const exp     = Math.floor(Date.now() / 1000) + 3600
    const header  = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
    const payload = btoa(JSON.stringify({ exp, id: 1, role: 'admin' }))
    localStorage.setItem('token', `${header}.${payload}.mock-signature`)
    localStorage.setItem('role', 'admin')
    localStorage.setItem('user', JSON.stringify({ id: 1, name: 'Admin Korisnik', role: 'admin' }))
  })
}

test.describe('Validacija mjerenja', () => {
  test.beforeEach(async ({ page }) => {
    await setupAdminAuth(page)
    await page.route('**/api/measurements/pending/count', r => r.fulfill({ json: { count: 2 } }))
    await page.route('**/api/measurements/pending',       r => r.fulfill({ json: MOCK_PENDING }))
    await page.route('**/api/alerts/unresolved',          r => r.fulfill({ json: { alerts: [] } }))
    await page.route('**/api/stations',                   r => r.fulfill({ json: { stations: [] } }))
    await page.route('**/api/users',                      r => r.fulfill({ json: { users: [] } }))
    await page.route('**/api/measurements',               r => r.fulfill({ json: { measurements: [] } }))

    const dashboard = new AdminDashboard(page)
    await dashboard.goto()
    await dashboard.navigateTo('Validacija mjerenja')
  })

  // ── Tabela mjerenja ───────────────────────────────────────────────────────────

  test('tabela mjerenja se učitava sa mock podacima', async ({ page }) => {
    const validation = new ValidationPage(page)
    await expect(validation.measurementTable).toBeVisible({ timeout: 10000 })
    await expect(validation.measurementTable).toContainText('Zenica - Centar')
    await expect(validation.measurementTable).toContainText('Kakanj - Centar')
  })

  test('prikazuje kartice sa brojevima pending, prihvaćenih i odbačenih', async ({ page }) => {
    const validation = new ValidationPage(page)
    await validation.measurementTable.waitFor({ timeout: 10000 })
    await expect(page.locator('div', { hasText: 'UKUPNO PENDING' }).first()).toBeVisible()
    await expect(page.locator('div', { hasText: 'PRIHVAĆENO' }).first()).toBeVisible()
    await expect(page.locator('div', { hasText: 'ODBAČENO' }).first()).toBeVisible()
  })

  test('filter po statusu pending prikazuje samo pending mjerenja', async ({ page }) => {
    const validation = new ValidationPage(page)
    await validation.measurementTable.waitFor({ timeout: 10000 })
    // default je pending — trebaju biti 2 pending reda
    const rows = await validation.measurementRows.count()
    expect(rows).toBe(2)
  })

  test('filter po statusu all prikazuje sva mjerenja', async ({ page }) => {
    const validation = new ValidationPage(page)
    await validation.measurementTable.waitFor({ timeout: 10000 })
    await validation.statusFilter.selectOption('all')
    await expect(validation.measurementRows).toHaveCount(3)
  })

  test('filter po postaji prikazuje samo mjerenja te postaje', async ({ page }) => {
    const validation = new ValidationPage(page)
    await validation.measurementTable.waitFor({ timeout: 10000 })
    await validation.statusFilter.selectOption('all')
    await validation.stationFilter.selectOption('Zenica - Centar')
    await expect(validation.measurementTable).toContainText('Zenica - Centar')
    await expect(validation.measurementTable).not.toContainText('Kakanj - Centar')
  })

  // ── Prihvatanje ───────────────────────────────────────────────────────────────

  test('prihvatanje mjerenja šalje PUT zahtjev i ažurira status', async ({ page }) => {
    await page.route('**/api/measurements/1/validate', r => r.fulfill({ json: { message: 'OK' } }))

    const validation = new ValidationPage(page)
    await validation.measurementTable.waitFor({ timeout: 10000 })
    const countBefore = await validation.measurementRows.count()
    const firstRow = validation.measurementRow(0)
    await validation.approveButton(firstRow).click()
    await expect(validation.measurementRows).toHaveCount(countBefore - 1, { timeout: 5000 })
  })

  // ── Odbijanje ─────────────────────────────────────────────────────────────────

  test('odbijanje mjerenja otvara modal za bilješku', async ({ page }) => {
    const validation = new ValidationPage(page)
    await validation.measurementTable.waitFor({ timeout: 10000 })
    const firstRow = validation.measurementRow(0)
    await validation.rejectButton(firstRow).click()
    await expect(validation.rejectModal).toBeVisible({ timeout: 5000 })
  })

  // ── Bulk operacije ────────────────────────────────────────────────────────────

  test('bulk prihvatanje traži potvrdu u dijalogu', async ({ page }) => {
    let dialogShown = false
    page.on('dialog', async dialog => {
      dialogShown = true
      await dialog.dismiss()
    })

    const validation = new ValidationPage(page)
    await validation.measurementTable.waitFor({ timeout: 10000 })
    await validation.bulkApproveBtn.click()
    expect(dialogShown).toBe(true)
  })

  test('bulk odbijanje traži razlog putem prompt dijaloga', async ({ page }) => {
    let promptShown = false
    page.on('dialog', async dialog => {
      promptShown = true
      await dialog.dismiss()
    })

    const validation = new ValidationPage(page)
    await validation.measurementTable.waitFor({ timeout: 10000 })
    await validation.bulkRejectBtn.click()
    expect(promptShown).toBe(true)
  })
})
