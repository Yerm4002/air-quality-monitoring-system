import { test, expect } from '@playwright/test'
import { AdminDashboard } from '../POM/AdminDashboard.js'
import { UserManagementPage } from '../POM/UserManagementPage.js'

const MOCK_USERS = {
  users: [
    { id: 1, name: 'Admin Korisnik',  email: 'admin@test.ba',    role: 'admin'    },
    { id: 2, name: 'Test Verifier',   email: 'verifier@test.ba', role: 'verifier' },
    { id: 3, name: 'Data Upravitelj', email: 'data@test.ba',     role: 'data_admin' },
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

test.describe('Upravljanje korisnicima', () => {
  test.beforeEach(async ({ page }) => {
    await setupAdminAuth(page)
    await page.route('**/api/users',                      r => r.fulfill({ json: MOCK_USERS }))
    await page.route('**/api/measurements/pending/count', r => r.fulfill({ json: { count: 0 } }))
    await page.route('**/api/alerts/unresolved',          r => r.fulfill({ json: { alerts: [] } }))
    await page.route('**/api/stations',                   r => r.fulfill({ json: { stations: [] } }))
    await page.route('**/api/measurements',               r => r.fulfill({ json: { measurements: [] } }))

    const dashboard = new AdminDashboard(page)
    await dashboard.goto()
    await dashboard.navigateTo('Korisnici')
  })

  // ── Tabela korisnika ──────────────────────────────────────────────────────────

  test('tabela korisnika se učitava sa mock podacima', async ({ page }) => {
    const userMgmt = new UserManagementPage(page)
    await expect(userMgmt.heading).toBeVisible({ timeout: 10000 })
    await expect(userMgmt.userTable).toBeVisible()
    await expect(userMgmt.userRows).toHaveCount(3)
  })

  test('prikazuje ispravne kolone', async ({ page }) => {
    const userMgmt = new UserManagementPage(page)
    await expect(userMgmt.userTable).toContainText('Ime')
    await expect(userMgmt.userTable).toContainText('E-mail')
    await expect(userMgmt.userTable).toContainText('Uloga')
    await expect(userMgmt.userTable).toContainText('Akcije')
  })

  test('prikazuje podatke korisnika', async ({ page }) => {
    const userMgmt = new UserManagementPage(page)
    await expect(userMgmt.userTable).toContainText('Admin Korisnik')
    await expect(userMgmt.userTable).toContainText('admin@test.ba')
    await expect(userMgmt.userTable).toContainText('verifier@test.ba')
  })

  // ── Promjena uloge ────────────────────────────────────────────────────────────

  test('klik na Promijeni ulogu prikazuje select i dugmad', async ({ page }) => {
    const userMgmt = new UserManagementPage(page)
    await userMgmt.userRows.first().waitFor({ timeout: 10000 })
    const row = userMgmt.userRowByEmail('verifier@test.ba')
    await userMgmt.editButton(row).click()
    await expect(userMgmt.roleSelect).toBeVisible()
    await expect(userMgmt.saveButton(row)).toBeVisible()
    await expect(userMgmt.cancelButton(row)).toBeVisible()
  })

  test('Odustani zatvara edit mod bez promjena', async ({ page }) => {
    const userMgmt = new UserManagementPage(page)
    await userMgmt.userRows.first().waitFor({ timeout: 10000 })
    const row = userMgmt.userRowByEmail('verifier@test.ba')
    await userMgmt.editButton(row).click()
    await expect(userMgmt.roleSelect).toBeVisible()
    await userMgmt.cancelButton(row).click()
    await expect(userMgmt.roleSelect).not.toBeVisible()
    await expect(userMgmt.editButton(row)).toBeVisible()
  })

  test('promjena uloge šalje PUT zahtjev i ažurira prikaz', async ({ page }) => {
    const updatedUser = { id: 2, name: 'Test Verifier', email: 'verifier@test.ba', role: 'station_manager' }
    await page.route('**/api/auth/users/2/role', r => r.fulfill({ json: { user: updatedUser } }))

    const userMgmt = new UserManagementPage(page)
    await userMgmt.userRows.first().waitFor({ timeout: 10000 })
    const row = userMgmt.userRowByEmail('verifier@test.ba')
    await userMgmt.editButton(row).click()
    await userMgmt.roleSelect.selectOption('station_manager')
    await userMgmt.saveButton(row).click()
    await expect(userMgmt.editButton(row)).toBeVisible({ timeout: 5000 })
  })

  // ── Brisanje korisnika ────────────────────────────────────────────────────────

  test('brisanje traži potvrdu u dijalogu', async ({ page }) => {
    let dialogShown = false
    page.on('dialog', async dialog => {
      dialogShown = true
      await dialog.dismiss()
    })

    const userMgmt = new UserManagementPage(page)
    await userMgmt.userRows.first().waitFor({ timeout: 10000 })
    const row = userMgmt.userRowByEmail('verifier@test.ba')
    await userMgmt.deleteButton(row).click()
    expect(dialogShown).toBe(true)
  })

  test('potvrda brisanja šalje DELETE zahtjev i uklanja korisnika iz tabele', async ({ page }) => {
    await page.route('**/api/users/2', r => r.fulfill({ json: { message: 'Korisnik obrisan' } }))
    page.on('dialog', async dialog => await dialog.accept())

    const userMgmt = new UserManagementPage(page)
    await userMgmt.userRows.first().waitFor({ timeout: 10000 })
    const row = userMgmt.userRowByEmail('verifier@test.ba')
    await userMgmt.deleteButton(row).click()
    await expect(userMgmt.userRows).toHaveCount(2, { timeout: 5000 })
    await expect(userMgmt.userTable).not.toContainText('verifier@test.ba')
  })

  test('odbijanje potvrde brisanja zadržava korisnika u tabeli', async ({ page }) => {
    page.on('dialog', async dialog => await dialog.dismiss())

    const userMgmt = new UserManagementPage(page)
    await userMgmt.userRows.first().waitFor({ timeout: 10000 })
    const row = userMgmt.userRowByEmail('verifier@test.ba')
    await userMgmt.deleteButton(row).click()
    await expect(userMgmt.userRows).toHaveCount(3)
  })
})
