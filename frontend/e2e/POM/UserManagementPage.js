export class UserManagementPage {
  constructor(page) {
    this.page = page

    this.heading     = page.locator('h2', { hasText: 'Upravljanje korisnicima' })
    this.userTable   = page.locator('table')
    this.userRows    = page.locator('tbody tr')

    this.roleSelect  = page.locator('select')

    this.editButton   = (rowLocator) => rowLocator.locator('button', { hasText: 'Izmijeni' })
    this.saveButton   = (rowLocator) => rowLocator.locator('button', { hasText: 'Sačuvaj' })
    this.cancelButton = (rowLocator) => rowLocator.locator('button', { hasText: 'Otkaži' })
    this.deleteButton = (rowLocator) => rowLocator.locator('button', { hasText: 'Obriši' })
  }

  userRow(index) {
    return this.userRows.nth(index)
  }

  userRowByEmail(email) {
    return this.userRows.filter({ hasText: email })
  }
}
