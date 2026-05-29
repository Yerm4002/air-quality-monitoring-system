export class LoginPage {
  constructor(page) {
    this.page = page

    this.emailInput    = page.locator('input[type="email"]')
    this.passwordInput = page.locator('input[type="password"]')
    this.submitButton  = page.locator('button[type="submit"]')
    this.errorMessage  = page.locator('.login-error')
    this.pageTitle     = page.locator('.login-title')
    this.loginCard     = page.locator('.login-card')
  }

  async goto() {
    await this.page.goto('/#/login')
  }

  async login(email, password) {
    await this.emailInput.fill(email)
    await this.passwordInput.fill(password)
    await this.submitButton.click()
  }
}
