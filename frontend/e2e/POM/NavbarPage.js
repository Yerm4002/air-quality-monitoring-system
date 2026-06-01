export class NavbarPage {
  constructor(page) {
    this.page = page

    this.navbar      = page.locator('nav.navbar')
    this.brandTitle  = page.locator('.navbar-title-main')
    this.loginButton = page.locator('.navbar-right .login-btn')

    this.navNaslovna  = page.locator('.nav-button', { hasText: 'Naslovna' })
    this.navMreze     = page.locator('.nav-button', { hasText: 'Mreže' })
    this.navPodaci    = page.locator('.nav-button', { hasText: 'Podaci' })
    this.navObavijesti = page.locator('.nav-button', { hasText: 'Obavijesti' })
    this.navDokumenti = page.locator('.nav-button', { hasText: 'Dokumenti' })
    this.navPrognoza  = page.locator('.nav-button', { hasText: 'Prognoza' })
    this.navKontakt   = page.locator('.nav-button', { hasText: 'Kontakt' })

    this.activeNavButton = page.locator('.nav-button--active')
  }
}
