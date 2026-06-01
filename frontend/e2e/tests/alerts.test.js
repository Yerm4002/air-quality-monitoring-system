import { test, expect } from '@playwright/test'
import { setupMocks } from '../mocks.js'
import { AlertsPage } from '../POM/AlertsPage.js'

test.describe('Obavijesti stranica', () => {
  test.beforeEach(async ({ page }) => {
    await setupMocks(page)
    await new AlertsPage(page).goto()
  })

  // ── Lista alarma ─────────────────────────────────────────────────────────────

  test('prikazuje listu alarma sa mock podacima', async ({ page }) => {
    const alerts = new AlertsPage(page)
    await expect(alerts.alertCards.first()).toBeVisible({ timeout: 10000 })
    await expect(alerts.alertsGrouped).toContainText('Zenica - Centar')
    await expect(alerts.alertsGrouped).toContainText('Kakanj - Centar')
  })

  test('prikazuje badge nivoa alarma', async ({ page }) => {
    const alerts = new AlertsPage(page)
    await alerts.alertCards.first().waitFor({ timeout: 10000 })
    await expect(page.locator('.alert-badge', { hasText: 'Visoko' })).toBeVisible()
    await expect(page.locator('.alert-badge', { hasText: 'Srednje' })).toBeVisible()
  })

  test('razriješeni alarm ima oznaku Riješeno', async ({ page }) => {
    const alerts = new AlertsPage(page)
    await alerts.alertCards.first().waitFor({ timeout: 10000 })
    await expect(page.locator('.alert-resolved-tag')).toBeVisible()
    await expect(page.locator('.alert-resolved-tag')).toContainText('Riješeno')
  })

  test('brojač prikazuje ukupan broj vidljivih alarma', async ({ page }) => {
    const alerts = new AlertsPage(page)
    await alerts.alertCards.first().waitFor({ timeout: 10000 })
    await expect(alerts.alertCount).toContainText('2')
  })

  // ── Filteri ──────────────────────────────────────────────────────────────────

  test('filter Aktivne skriva razriješene alarme', async ({ page }) => {
    const alerts = new AlertsPage(page)
    await alerts.alertCards.first().waitFor({ timeout: 10000 })
    await alerts.statusFilter.selectOption('active')
    await expect(alerts.alertCards).toHaveCount(1)
    await expect(page.locator('.alert-resolved-tag')).toHaveCount(0)
  })

  test('filter Riješene prikazuje samo razriješene alarme', async ({ page }) => {
    const alerts = new AlertsPage(page)
    await alerts.alertCards.first().waitFor({ timeout: 10000 })
    await alerts.statusFilter.selectOption('resolved')
    await expect(alerts.alertCards).toHaveCount(1)
    await expect(page.locator('.alert-resolved-tag')).toBeVisible()
  })

  test('filter po nivou Visoko prikazuje samo visoke alarme', async ({ page }) => {
    const alerts = new AlertsPage(page)
    await alerts.alertCards.first().waitFor({ timeout: 10000 })
    await alerts.levelFilter.selectOption('high')
    await expect(alerts.alertCards).toHaveCount(1)
    await expect(page.locator('.alert-badge', { hasText: 'Visoko' })).toBeVisible()
    await expect(page.locator('.alert-badge', { hasText: 'Srednje' })).toHaveCount(0)
  })

  test('filter po postaji prikazuje samo alarme te postaje', async ({ page }) => {
    const alerts = new AlertsPage(page)
    await alerts.alertCards.first().waitFor({ timeout: 10000 })
    await alerts.stationFilter.selectOption('Zenica - Centar')
    await expect(alerts.alertCards).toHaveCount(1)
    await expect(alerts.alertsGrouped).toContainText('Zenica - Centar')
    await expect(alerts.alertsGrouped).not.toContainText('Kakanj - Centar')
  })

  // ── Pretplata ────────────────────────────────────────────────────────────────

  test('forma za pretplatu se otvara i zatvara', async ({ page }) => {
    const alerts = new AlertsPage(page)
    await alerts.openSubscribeForm()
    await expect(alerts.subscribeBox).toBeVisible()
    await expect(alerts.subscribeEmail).toBeVisible()
    await alerts.openSubscribeForm()
    await expect(alerts.subscribeBox).not.toBeVisible()
  })

  test('pretplata se uspješno šalje', async ({ page }) => {
    await page.route('**/api/public/subscribe', r => r.fulfill({ json: { message: 'OK' } }))
    const alerts = new AlertsPage(page)
    await alerts.subscribe('test@email.ba')
    await expect(alerts.subscribeMsg).toContainText('Uspješno ste se pretplatili')
  })

  test('pretplata čisti email polje nakon uspješnog slanja', async ({ page }) => {
    await page.route('**/api/public/subscribe', r => r.fulfill({ json: { message: 'OK' } }))
    const alerts = new AlertsPage(page)
    await alerts.subscribe('test@email.ba')
    await expect(alerts.subscribeEmail).toHaveValue('')
  })

  test('pretplata prikazuje grešku ako server vrati grešku', async ({ page }) => {
    await page.route('**/api/public/subscribe', r => r.fulfill({ status: 500, json: { error: 'Greška servera' } }))
    const alerts = new AlertsPage(page)
    await alerts.subscribe('test@email.ba')
    await expect(alerts.subscribeMsg).toBeVisible()
  })
})
