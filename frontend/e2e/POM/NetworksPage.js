export class NetworksPage {
  constructor(page) {
    this.page = page

    this.pageTitle    = page.locator('.page-title')
    this.pageSubtitle = page.locator('.page-subtitle')

    this.networkCards   = page.locator('.network-card')
    this.stationsTable  = page.locator('.stations-table')
    this.stationRows    = page.locator('.station-row')

    this.loadingMessage = page.locator('.loading-msg')
    this.errorMessage   = page.locator('.error-msg')
  }

  async goto() {
    await this.page.goto('/#/mreze')
  }
}
