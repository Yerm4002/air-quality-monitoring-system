export class ValidationPage {
  constructor(page) {
    this.page = page

    this.stationFilter   = page.locator('select').nth(0)
    this.pollutantFilter = page.locator('select').nth(1)
    this.statusFilter    = page.locator('select').nth(2)
    this.sortSelect      = page.locator('select').nth(3)

    this.summaryCards    = page.locator('div').filter({ hasText: 'UKUPNO PENDING' }).locator('..')
    this.pendingCount    = page.locator('div', { hasText: 'UKUPNO PENDING' }).locator('+ div')

    this.measurementTable = page.locator('table')
    this.measurementRows  = page.locator('tbody tr')

    this.bulkApproveBtn = page.locator('button', { hasText: /Prihvati sve/i })
    this.bulkRejectBtn  = page.locator('button', { hasText: /Odbaci sve/i })

    this.approveButton = (rowLocator) => rowLocator.locator('button', { hasText: /Prihvati/i })
    this.rejectButton  = (rowLocator) => rowLocator.locator('button', { hasText: /Odbaci/i })
    this.correctButton = (rowLocator) => rowLocator.locator('button', { hasText: /Koriguj/i })

    this.correctModal       = page.locator('[role="dialog"], .modal')
    this.correctedValueInput = page.locator('input[type="number"]')
    this.correctionNoteInput = page.locator('textarea, input[placeholder*="bilješka"], input[placeholder*="napomena"]')
    this.confirmCorrectBtn  = page.locator('button', { hasText: /Potvrdi|Sačuvaj/i })

    this.rejectModal    = page.locator('h3', { hasText: 'Odbacivanje mjerenja' })
    this.rejectNoteInput = page.locator('textarea').first()
    this.confirmRejectBtn = page.locator('button', { hasText: /Odbaci/i }).last()

    this.paginationPrev = page.locator('button', { hasText: /Prethodno|←/i })
    this.paginationNext = page.locator('button', { hasText: /Sljedeće|→/i })
  }

  measurementRow(index) {
    return this.measurementRows.nth(index)
  }
}
