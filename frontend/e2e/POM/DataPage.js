export class DataPage {
  constructor(page) {
    this.page = page

    this.pageTitle    = page.locator('.page-title')

    this.stationSelect   = page.locator('.controls-bar select').first()
    this.pollutantSelect = page.locator('.controls-bar select').nth(1)
    this.exportButton    = page.locator('.export-btn')

    this.viewTabs      = page.locator('.view-tabs')
    this.tabSatni      = page.locator('.view-tab', { hasText: 'Satni' })
    this.tabDnevni     = page.locator('.view-tab', { hasText: 'Dnevni' })
    this.tabMjesecni   = page.locator('.view-tab', { hasText: 'Mjesečni' })
    this.tabGodisnji   = page.locator('.view-tab', { hasText: 'Godišnji' })
    this.activeTab     = page.locator('.view-tab--active')

    this.statCards    = page.locator('.stat-card')
    this.chartCards   = page.locator('.chart-card')
    this.dataTable    = page.locator('.stations-table')

    this.loadingMessage = page.locator('.loading-msg')
    this.errorMessage   = page.locator('.error-msg')
    this.exportError    = page.locator('.error-msg')
  }

  async goto() {
    await this.page.goto('/#/podaci')
  }

  async selectTab(label) {
    await this.page.locator('.view-tab', { hasText: label }).click()
  }

  async selectStation(stationId) {
    await this.stationSelect.selectOption(String(stationId))
  }

  async selectPollutant(key) {
    await this.pollutantSelect.selectOption(key)
  }
}
