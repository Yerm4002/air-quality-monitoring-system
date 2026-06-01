export class AlertsPage {
  constructor(page) {
    this.page = page

    this.pageTitle    = page.locator('.page-title')

    this.statusFilter    = page.locator('.controls-bar select').nth(0)
    this.stationFilter   = page.locator('.controls-bar select').nth(1)
    this.pollutantFilter = page.locator('.controls-bar select').nth(2)
    this.levelFilter     = page.locator('.controls-bar select').nth(3)
    this.sortSelect      = page.locator('.controls-bar select').nth(4)

    this.alertCount         = page.locator('.alert-count')
    this.subscribeToggleBtn = page.locator('.subscribe-toggle-btn')

    this.subscribeBox    = page.locator('.subscribe-box')
    this.subscribeEmail  = page.locator('.sub-input')
    this.subscribeRegion = page.locator('.subscribe-form select').nth(0)
    this.subscribeLevel  = page.locator('.subscribe-form select').nth(1)
    this.subscribeSubmit = page.locator('.subscribe-form button[type="submit"]')
    this.subscribeMsg    = page.locator('.sub-success, .subscribe-box .error-msg')

    this.alertsGrouped  = page.locator('.alerts-grouped')
    this.alertDayGroups = page.locator('.alert-day-group')
    this.alertCards     = page.locator('.alert-card')
    this.alertBadges    = page.locator('.alert-badge')

    this.emptyState     = page.locator('.empty-state')
    this.loadingMessage = page.locator('.loading-msg')
    this.errorMessage   = page.locator('.error-msg')
  }

  async goto() {
    await this.page.goto('/#/obavijesti')
  }

  async openSubscribeForm() {
    await this.subscribeToggleBtn.click()
  }

  async subscribe(email, region = 'all', level = 'all') {
    await this.openSubscribeForm()
    await this.subscribeEmail.fill(email)
    if (region !== 'all') await this.subscribeRegion.selectOption(region)
    if (level !== 'all')  await this.subscribeLevel.selectOption(level)
    await this.subscribeSubmit.click()
  }
}
