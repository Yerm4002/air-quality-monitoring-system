export class HomePage {
  constructor(page) {
    this.page = page

    this.pageTitle    = page.locator('.page-title').first()
    this.legendBar    = page.locator('.legend-bar')
    this.legendItems  = page.locator('.legend-item')

    this.zoneSelect      = page.locator('#zone-select')
    this.timeRangeSelect = page.locator('#time-select')

    this.map          = page.locator('.leaflet-container')
    this.stationsTable = page.locator('.stations-table')
    this.stationRows  = page.locator('.station-row')

    this.loadingMessage = page.locator('.loading-msg')
    this.errorMessage   = page.locator('.error-msg')
    this.disclaimer     = page.locator('.disclaimer')
  }

  async goto() {
    await this.page.goto('/')
  }

  async filterByZone(zone) {
    await this.zoneSelect.selectOption(zone)
  }

  async filterByTimeRange(hours) {
    await this.timeRangeSelect.selectOption(String(hours))
  }
}
