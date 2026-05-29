export class ForecastPage {
  constructor(page) {
    this.page = page

    this.pageTitle    = page.locator('.page-title')
    this.pageSubtitle = page.locator('.page-subtitle')

    this.forecastMap   = page.locator('.forecast-map, .leaflet-container')
    this.stationSelect = page.locator('select').first()
    this.forecastCards = page.locator('.forecast-card, .forecast-day')
    this.chartCard     = page.locator('.chart-card, .recharts-responsive-container')

    this.loadingMessage = page.locator('.loading-msg')
    this.errorMessage   = page.locator('.error-msg')
  }

  async goto() {
    await this.page.goto('/#/prognoza')
  }
}
