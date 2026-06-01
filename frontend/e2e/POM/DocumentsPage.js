export class DocumentsPage {
  constructor(page) {
    this.page = page

    this.pageTitle    = page.locator('.page-title')

    this.categoryTabs  = page.locator('.category-tabs')
    this.categoryTab   = (label) => page.locator('.cat-tab', { hasText: label })
    this.activeTab     = page.locator('.cat-tab--active')

    this.searchInput   = page.locator('.doc-search')

    this.docList       = page.locator('.doc-list')
    this.docItems      = page.locator('.doc-item')
    this.docTitles     = page.locator('.doc-title')
    this.downloadBtns  = page.locator('.download-btn')

    this.emptyState    = page.locator('.empty-state')
    this.errorMessage  = page.locator('.error-msg')
  }

  async goto() {
    await this.page.goto('/#/dokumenti')
  }

  async filterByCategory(label) {
    await this.categoryTab(label).click()
  }

  async search(query) {
    await this.searchInput.fill(query)
  }
}
