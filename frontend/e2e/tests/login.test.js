import { test, expect } from '@playwright/test'
import { LoginPage } from '../POM/LoginPage.js'

function mockToken(role = 'admin') {
  const exp     = Math.floor(Date.now() / 1000) + 3600
  const header  = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = btoa(JSON.stringify({ exp, id: 1, role }))
  return `${header}.${payload}.mock-signature`
}

test.describe('Stranica za prijavu', () => {
  test.beforeEach(async ({ page }) => {
    await new LoginPage(page).goto()
  })

  // ── Prikaz ────────────────────────────────────────────────────────────────────

  test('prikazuje formu za prijavu', async ({ page }) => {
    const login = new LoginPage(page)
    await expect(login.loginCard).toBeVisible()
    await expect(login.pageTitle).toContainText('Prijava u sistem')
    await expect(login.emailInput).toBeVisible()
    await expect(login.passwordInput).toBeVisible()
    await expect(login.submitButton).toBeVisible()
    await expect(login.submitButton).toContainText('Prijavi se')
  })

  // ── Uspješna prijava ──────────────────────────────────────────────────────────

  test('uspješna prijava kao admin preusmjerava na admin panel', async ({ page }) => {
    await page.route('**/api/auth/login', r => r.fulfill({
      json: { token: mockToken('admin'), user: { id: 1, name: 'Admin', role: 'admin' } },
    }))

    const login = new LoginPage(page)
    await login.login('admin@test.ba', 'password123')
    await expect(page).toHaveURL(/admin/, { timeout: 5000 })
  })

  test('uspješna prijava čuva token i ulogu u localStorage', async ({ page }) => {
    await page.route('**/api/auth/login', r => r.fulfill({
      json: { token: mockToken('admin'), user: { id: 1, name: 'Admin', role: 'admin' } },
    }))

    const login = new LoginPage(page)
    await login.login('admin@test.ba', 'password123')
    await page.waitForURL(/admin/, { timeout: 5000 })

    const token = await page.evaluate(() => localStorage.getItem('token'))
    const role  = await page.evaluate(() => localStorage.getItem('role'))
    expect(token).not.toBeNull()
    expect(role).toBe('admin')
  })

  // ── Neispravni podaci ─────────────────────────────────────────────────────────

  test('pogrešna lozinka prikazuje poruku o grešci', async ({ page }) => {
    await page.route('**/api/auth/login', r => r.fulfill({
      status: 401,
      json: { error: 'Neispravni podaci za prijavu' },
    }))

    const login = new LoginPage(page)
    await login.login('admin@test.ba', 'pogresna-lozinka')
    await expect(login.errorMessage).toBeVisible({ timeout: 5000 })
    await expect(login.errorMessage).toContainText('Neispravni podaci za prijavu')
  })

  test('nepostojeći korisnik prikazuje poruku o grešci', async ({ page }) => {
    await page.route('**/api/auth/login', r => r.fulfill({
      status: 404,
      json: { error: 'Korisnik nije pronađen' },
    }))

    const login = new LoginPage(page)
    await login.login('nepostojeci@test.ba', 'password123')
    await expect(login.errorMessage).toBeVisible({ timeout: 5000 })
  })

  test('greška servera prikazuje poruku o grešci', async ({ page }) => {
    await page.route('**/api/auth/login', r => r.abort('failed'))

    const login = new LoginPage(page)
    await login.login('admin@test.ba', 'password123')
    await expect(login.errorMessage).toBeVisible({ timeout: 5000 })
    await expect(login.errorMessage).toContainText('Ne mogu se spojiti na server')
  })

  // ── Validacija forme ──────────────────────────────────────────────────────────

  test('prazno email polje blokira slanje forme', async ({ page }) => {
    const login = new LoginPage(page)
    await login.passwordInput.fill('password123')
    await login.submitButton.click()
    const validity = await login.emailInput.evaluate(el => el.validity.valid)
    expect(validity).toBe(false)
  })

  test('prazno polje lozinke blokira slanje forme', async ({ page }) => {
    const login = new LoginPage(page)
    await login.emailInput.fill('admin@test.ba')
    await login.submitButton.click()
    const validity = await login.passwordInput.evaluate(el => el.validity.valid)
    expect(validity).toBe(false)
  })

  test('dugme je onemogućeno tokom prijave', async ({ page }) => {
    await page.route('**/api/auth/login', async r => {
      await new Promise(res => setTimeout(res, 500))
      r.fulfill({ json: { token: mockToken('admin'), user: { id: 1, name: 'Admin', role: 'admin' } } })
    })

    const login = new LoginPage(page)
    await login.emailInput.fill('admin@test.ba')
    await login.passwordInput.fill('password123')
    await login.submitButton.click()
    await expect(login.submitButton).toBeDisabled()
  })
})
