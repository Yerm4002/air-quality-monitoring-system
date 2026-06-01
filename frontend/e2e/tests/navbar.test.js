import { test, expect } from '@playwright/test'
import { setupMocks } from '../mocks.js'
import { NavbarPage } from '../POM/NavbarPage.js'

test.describe('Navbar', () => {
  test.beforeEach(async ({ page }) => {
    await setupMocks(page)
    await page.goto('/')
  })

  test('prikazuje sve navigacijske linkove', async ({ page }) => {
    const navbar = new NavbarPage(page)
    await expect(navbar.navbar).toBeVisible()
    await expect(navbar.navNaslovna).toBeVisible()
    await expect(navbar.navMreze).toBeVisible()
    await expect(navbar.navPodaci).toBeVisible()
    await expect(navbar.navObavijesti).toBeVisible()
    await expect(navbar.navDokumenti).toBeVisible()
    await expect(navbar.navPrognoza).toBeVisible()
    await expect(navbar.navKontakt).toBeVisible()
  })

  test('prikazuje naziv i logo institucije', async ({ page }) => {
    const navbar = new NavbarPage(page)
    await expect(navbar.brandTitle).toContainText('ZENIČKO-DOBOJSKOM KANTONU')
  })

  test('Naslovna link je aktivan pri učitavanju početne stranice', async ({ page }) => {
    const navbar = new NavbarPage(page)
    await expect(navbar.activeNavButton).toContainText('Naslovna')
  })

  test('aktivan link se mijenja pri navigaciji na Podaci', async ({ page }) => {
    const navbar = new NavbarPage(page)
    await navbar.navPodaci.click()
    await expect(page).toHaveURL(/podaci/)
    await expect(navbar.activeNavButton).toContainText('Podaci')
  })

  test('aktivan link se mijenja pri navigaciji na Obavijesti', async ({ page }) => {
    const navbar = new NavbarPage(page)
    await navbar.navObavijesti.click()
    await expect(page).toHaveURL(/obavijesti/)
    await expect(navbar.activeNavButton).toContainText('Obavijesti')
  })

  test('dugme za prijavu vodi na stranicu za prijavu', async ({ page }) => {
    const navbar = new NavbarPage(page)
    await navbar.loginButton.click()
    await expect(page).toHaveURL(/login/)
  })
})
