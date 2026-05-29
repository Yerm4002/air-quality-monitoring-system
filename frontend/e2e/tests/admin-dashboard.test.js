import { test, expect } from '@playwright/test'
import { AdminDashboard } from '../POM/AdminDashboard.js'

const MOCK_STATIONS = {
  stations: [
    { station_id: 1, station_name: 'Zenica - Centar', city: 'Zenica', status: 'active',    latitude: '44.2036', longitude: '17.9078' },
    { station_id: 2, station_name: 'Kakanj - Centar', city: 'Kakanj', status: 'inactive',  latitude: '44.1333', longitude: '18.1167' },
  ],
}

const MOCK_ALERTS = {
  alerts: [
    { alert_id: 1, alert_level: 'high', message: 'PM10 prekoračenje', created_at: new Date().toISOString(), is_resolved: false, stations: { station_name: 'Zenica - Centar' } },
  ],
}

const MOCK_USERS = {
  users: [
    { id: 1, name: 'Admin Korisnik', email: 'admin@test.ba',    role: 'admin'    },
    { id: 2, name: 'Test Verifier',  email: 'verifier@test.ba', role: 'verifier' },
  ],
}

const MOCK_MEASUREMENTS = {
  measurements: [
    { measurement_id: 1, value: '45.2', timestamp: new Date().toISOString(), validation_status: 'pending', stations: { station_name: 'Zenica - Centar' }, pollutants: { name: 'PM10', unit: 'µg/m³' } },
  ],
}

async function setupAdminMocks(page) {
  await page.route('**/api/stations',                    r => r.fulfill({ json: MOCK_STATIONS }))
  await page.route('**/api/measurements/pending/count',  r => r.fulfill({ json: { count: 5 } }))
  await page.route('**/api/alerts/unresolved',           r => r.fulfill({ json: MOCK_ALERTS }))
  await page.route('**/api/users',                       r => r.fulfill({ json: MOCK_USERS }))
  await page.route('**/api/measurements',                r => r.fulfill({ json: MOCK_MEASUREMENTS }))
}

// Generates a mock JWT with 1-hour expiry — satisfies PrivateRoute's expiry check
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

test.describe('Admin Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await setupAdminAuth(page)
    await setupAdminMocks(page)
    await new AdminDashboard(page).goto()
  })

  test('prikazuje sidebar sa svim opcijama za admin ulogu', async ({ page }) => {
    const dashboard = new AdminDashboard(page)
    await expect(dashboard.sidebar).toBeVisible()
    await expect(dashboard.navDashboard).toBeVisible()
    await expect(dashboard.navValidation).toBeVisible()
    await expect(dashboard.navStations).toBeVisible()
    await expect(dashboard.navUsers).toBeVisible()
    await expect(dashboard.navAlerts).toBeVisible()
    await expect(dashboard.navDocuments).toBeVisible()
    await expect(dashboard.navStatistics).toBeVisible()
    await expect(dashboard.navReports).toBeVisible()
  })

  test('stat kartice su vidljive nakon učitavanja', async ({ page }) => {
    const dashboard = new AdminDashboard(page)
    await expect(dashboard.statsGrid).toBeVisible({ timeout: 10000 })
    await expect(dashboard.statActiveStations).toBeVisible()
    await expect(dashboard.statPendingMeasurements).toBeVisible()
    await expect(dashboard.statAlerts).toBeVisible()
    await expect(dashboard.statUsers).toBeVisible()
  })

  test('stat kartica Aktivne postaje prikazuje broj aktivnih postaja', async ({ page }) => {
    const dashboard = new AdminDashboard(page)
    await dashboard.statsGrid.waitFor({ timeout: 10000 })
    // 1 od 2 mock postaje je active
    await expect(dashboard.statActiveStations.locator('.stat-value')).toContainText('1')
  })

  test('stat kartica Korisnici prikazuje broj korisnika', async ({ page }) => {
    const dashboard = new AdminDashboard(page)
    await dashboard.statsGrid.waitFor({ timeout: 10000 })
    await expect(dashboard.statUsers.locator('.stat-value')).toContainText('2')
  })

  test('klik na stat karticu Aktivne postaje prebacuje na panel Postaje', async ({ page }) => {
    const dashboard = new AdminDashboard(page)
    await dashboard.statsGrid.waitFor({ timeout: 10000 })
    await dashboard.statActiveStations.click()
    await expect(dashboard.pageTitle).toContainText('Postaje')
    await expect(dashboard.navStations).toHaveClass(/active/)
  })

  test('sidebar navigacija prebacuje na Validacija mjerenja panel', async ({ page }) => {
    const dashboard = new AdminDashboard(page)
    await dashboard.navigateTo('Validacija mjerenja')
    await expect(dashboard.pageTitle).toContainText('Validacija mjerenja')
    await expect(dashboard.navValidation).toHaveClass(/active/)
  })

  test('sidebar navigacija prebacuje na Korisnici panel', async ({ page }) => {
    const dashboard = new AdminDashboard(page)
    await dashboard.navigateTo('Korisnici')
    await expect(dashboard.pageTitle).toContainText('Korisnici')
    await expect(dashboard.navUsers).toHaveClass(/active/)
  })

  test('sidebar navigacija prebacuje na Alarmi panel', async ({ page }) => {
    const dashboard = new AdminDashboard(page)
    await dashboard.navigateTo('Alarmi')
    await expect(dashboard.pageTitle).toContainText('Alarmi')
  })

  test('odjava briše localStorage i preusmjerava van admin stranice', async ({ page }) => {
    const dashboard = new AdminDashboard(page)
    await dashboard.logout()
    await expect(page.locator('.admin-sidebar')).not.toBeVisible({ timeout: 5000 })
    const token = await page.evaluate(() => localStorage.getItem('token'))
    expect(token).toBeNull()
  })
})
