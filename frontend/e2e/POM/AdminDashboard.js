export class AdminDashboard {
  constructor(page) {
    this.page = page

    this.sidebar      = page.locator('.admin-sidebar')
    this.sidebarItems = page.locator('.sidebar-item')
    this.activeSidebarItem = page.locator('.sidebar-item.active')

    this.navDashboard   = page.locator('.sidebar-item', { hasText: 'Dashboard' })
    this.navValidation  = page.locator('.sidebar-item', { hasText: 'Validacija mjerenja' })
    this.navStations    = page.locator('.sidebar-item', { hasText: 'Postaje' })
    this.navUsers       = page.locator('.sidebar-item', { hasText: 'Korisnici' })
    this.navAlerts      = page.locator('.sidebar-item', { hasText: 'Alarmi' })
    this.navDocuments   = page.locator('.sidebar-item', { hasText: 'Dokumenti' })
    this.navStatistics  = page.locator('.sidebar-item', { hasText: 'Statistike' })
    this.navReports     = page.locator('.sidebar-item', { hasText: 'Izvještaji' })
    this.navImportLogs  = page.locator('.sidebar-item', { hasText: 'Import logovi' })

    this.logoutButton   = page.locator('.logout-btn')

    this.pageTitle      = page.locator('.admin-page-title')
    this.userInfo       = page.locator('.admin-user')

    this.statsGrid      = page.locator('.stats-grid')
    this.statCards      = page.locator('.stats-grid .stat-card')
    this.statActiveStations   = page.locator('.stat-card', { hasText: 'Aktivne postaje' })
    this.statPendingMeasurements = page.locator('.stat-card', { hasText: 'Pending mjerenja' })
    this.statAlerts     = page.locator('.stat-card', { hasText: 'Alarmi' })
    this.statUsers      = page.locator('.stat-card', { hasText: 'Korisnici' })

    this.pendingTable   = page.locator('.admin-table')
    this.recentAlerts   = page.locator('.alerts-list')
  }

  async goto() {
    await this.page.goto('/#/admin')
  }

  async navigateTo(section) {
    await this.page.locator('.sidebar-item', { hasText: section }).click()
  }

  async logout() {
    await this.logoutButton.click()
  }
}
