export class StationManagementPage {
  constructor(page) {
    this.page = page

    this.heading      = page.locator('h2', { hasText: 'Upravljanje postajama' })
    this.stationTable = page.locator('table')
    this.stationRows  = page.locator('tbody tr')

    this.colHeaders = {
      id:        page.locator('th', { hasText: 'ID' }),
      name:      page.locator('th', { hasText: 'Naziv' }),
      city:      page.locator('th', { hasText: 'Grad' }),
      status:    page.locator('th', { hasText: 'Status' }),
    }
  }

  stationRow(index) {
    return this.stationRows.nth(index)
  }

  stationRowByName(name) {
    return this.stationRows.filter({ hasText: name })
  }

  statusBadge(rowLocator) {
    return rowLocator.locator('span').last()
  }
}
