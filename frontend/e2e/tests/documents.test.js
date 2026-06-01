import { test, expect } from '@playwright/test'
import { setupMocks } from '../mocks.js'
import { DocumentsPage } from '../POM/DocumentsPage.js'

test.describe('Dokumenti stranica', () => {
  test.beforeEach(async ({ page }) => {
    await setupMocks(page)
    await new DocumentsPage(page).goto()
  })

  // ── Lista dokumenata ──────────────────────────────────────────────────────────

  test('prikazuje listu dokumenata sa mock podacima', async ({ page }) => {
    const docs = new DocumentsPage(page)
    await expect(docs.docItems.first()).toBeVisible({ timeout: 10000 })
    await expect(docs.docList).toContainText('Godišnji izvještaj 2024')
    await expect(docs.docList).toContainText('Akcijski plan zaštite zraka')
  })

  test('svaki dokument ima naslov, meta podatke i dugme za preuzimanje', async ({ page }) => {
    const docs = new DocumentsPage(page)
    await docs.docItems.first().waitFor({ timeout: 10000 })
    await expect(docs.docTitles.first()).toBeVisible()
    await expect(docs.downloadBtns.first()).toBeVisible()
    await expect(docs.downloadBtns.first()).toContainText('Preuzmi')
  })

  test('prikazuje ikonu dokumenta', async ({ page }) => {
    const docs = new DocumentsPage(page)
    await docs.docItems.first().waitFor({ timeout: 10000 })
    await expect(page.locator('.doc-icon').first()).toBeVisible()
  })

  // ── Kategorijski filteri ──────────────────────────────────────────────────────

  test('tab Svi dokumenti je aktivan po defaultu', async ({ page }) => {
    const docs = new DocumentsPage(page)
    await expect(docs.activeTab).toContainText('Svi dokumenti')
    await expect(docs.docItems).toHaveCount(2)
  })

  test('filter Godišnji izvještaji prikazuje samo izvještaje', async ({ page }) => {
    const docs = new DocumentsPage(page)
    await docs.docItems.first().waitFor({ timeout: 10000 })
    await docs.filterByCategory('Godišnji izvještaji')
    await expect(docs.activeTab).toContainText('Godišnji izvještaji')
    await expect(docs.docItems).toHaveCount(1)
    await expect(docs.docList).toContainText('Godišnji izvještaj 2024')
    await expect(docs.docList).not.toContainText('Akcijski plan')
  })

  test('filter Akcijski planovi prikazuje samo planove', async ({ page }) => {
    const docs = new DocumentsPage(page)
    await docs.docItems.first().waitFor({ timeout: 10000 })
    await docs.filterByCategory('Akcijski planovi')
    await expect(docs.docItems).toHaveCount(1)
    await expect(docs.docList).toContainText('Akcijski plan zaštite zraka')
  })

  test('filter kategorije bez dokumenata prikazuje empty state', async ({ page }) => {
    const docs = new DocumentsPage(page)
    await docs.docItems.first().waitFor({ timeout: 10000 })
    await docs.filterByCategory('Metodologija')
    await expect(docs.emptyState).toBeVisible()
    await expect(docs.emptyState).toContainText('Nema dokumenata')
  })

  // ── Pretraga ──────────────────────────────────────────────────────────────────

  test('pretraga po naslovu filtrira rezultate', async ({ page }) => {
    const docs = new DocumentsPage(page)
    await docs.docItems.first().waitFor({ timeout: 10000 })
    await docs.search('Godišnji')
    await expect(docs.docItems).toHaveCount(1)
    await expect(docs.docList).toContainText('Godišnji izvještaj 2024')
  })

  test('pretraga koja ne odgovara prikazuje empty state', async ({ page }) => {
    const docs = new DocumentsPage(page)
    await docs.docItems.first().waitFor({ timeout: 10000 })
    await docs.search('nepostojeci dokument xyz')
    await expect(docs.emptyState).toBeVisible()
    await expect(docs.emptyState).toContainText('Nema dokumenata')
  })

  test('pretraga je case-insensitive', async ({ page }) => {
    const docs = new DocumentsPage(page)
    await docs.docItems.first().waitFor({ timeout: 10000 })
    await docs.search('godišnji')
    await expect(docs.docItems).toHaveCount(1)
  })
})
