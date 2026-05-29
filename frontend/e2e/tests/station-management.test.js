import { test, expect } from '@playwright/test'
import { AdminDashboard } from '../POM/AdminDashboard.js'
import { StationManagementPage } from '../POM/StationManagementPage.js'

const MOCK_STATIONS = {
  stations: [
    { station_id: 1, station_name: 'Zenica - Centar',  city: 'Zenica',  latitude: '44.2036', longitude: '17.9078', status: 'active'      },
    { station_id: 2, station_name: 'Kakanj - Centar',  city: 'Kakanj',  latitude: '44.1333', longitude: '18.1167', status: 'inactive'    },
    { station_id: 3, station_name: 'Visoko - Centar',  city: 'Visoko',  latitude: '43.9897', longitude: '18.1780', status: 'maintenance' },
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

test.describe('Upravljanje postajama', () => {
  test.beforeEach(async ({ page }) => {
    await setupAdminAuth(page)
    await page.route('**/api/stations',                   r => r.fulfill({ json: MOCK_STATIONS }))
    await page.route('**/api/measurements/pending/count', r => r.fulfill({ json: { count: 0 } }))
    await page.route('**/api/alerts/unresolved',          r => r.fulfill({ json: { alerts: [] } }))
    await page.route('**/api/users',                      r => r.fulfill({ json: { users: [] } }))
    await page.route('**/api/measurements',               r => r.fulfill({ json: { measurements: [] } }))

    const dashboard = new AdminDashboard(page)
    await dashboard.goto()
    await dashboard.navigateTo('Postaje')
  })

  // ── Tabela postaja ────────────────────────────────────────────────────────────

  test('tabela postaja se učitava sa mock podacima', async ({ page }) => {
    const stations = new StationManagementPage(page)
    await expect(stations.heading).toBeVisible({ timeout: 10000 })
    await expect(stations.stationTable).toBeVisible()
    await expect(stations.stationRows).toHaveCount(3)
  })

  test('prikazuje ispravne kolone', async ({ page }) => {
    const stations = new StationManagementPage(page)
    await expect(stations.stationTable).toContainText('ID')
    await expect(stations.stationTable).toContainText('Naziv')
    await expect(stations.stationTable).toContainText('Grad')
    await expect(stations.stationTable).toContainText('Status')
  })

  test('prikazuje podatke svih mock postaja', async ({ page }) => {
    const stations = new StationManagementPage(page)
    await stations.stationRows.first().waitFor({ timeout: 10000 })
    await expect(stations.stationTable).toContainText('Zenica - Centar')
    await expect(stations.stationTable).toContainText('Kakanj - Centar')
    await expect(stations.stationTable).toContainText('Visoko - Centar')
  })

  test('prikazuje grad za svaku postaju', async ({ page }) => {
    const stations = new StationManagementPage(page)
    await stations.stationRows.first().waitFor({ timeout: 10000 })
    await expect(stations.stationTable).toContainText('Zenica')
    await expect(stations.stationTable).toContainText('Kakanj')
    await expect(stations.stationTable).toContainText('Visoko')
  })

  // ── Status badge ──────────────────────────────────────────────────────────────

  test('aktivna postaja prikazuje status badge', async ({ page }) => {
    const stations = new StationManagementPage(page)
    await stations.stationRows.first().waitFor({ timeout: 10000 })
    const activeRow = stations.stationRowByName('Zenica - Centar')
    await expect(stations.statusBadge(activeRow)).toContainText('active')
  })

  test('neaktivna postaja prikazuje status badge', async ({ page }) => {
    const stations = new StationManagementPage(page)
    await stations.stationRows.first().waitFor({ timeout: 10000 })
    const inactiveRow = stations.stationRowByName('Kakanj - Centar')
    await expect(stations.statusBadge(inactiveRow)).toContainText('inactive')
  })

  test('postaja u održavanju prikazuje status badge', async ({ page }) => {
    const stations = new StationManagementPage(page)
    await stations.stationRows.first().waitFor({ timeout: 10000 })
    const maintenanceRow = stations.stationRowByName('Visoko - Centar')
    await expect(stations.statusBadge(maintenanceRow)).toContainText('maintenance')
  })
})
