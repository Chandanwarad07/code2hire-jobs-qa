class LoginPage {
  visit(nextPath = '/admin/jobs') {
    const query = nextPath ? `?next=${encodeURIComponent(nextPath)}` : '';
    cy.visit(`/login${query}`);
    return this;
  }

  getEmailInput() {
    return cy.get('#f1');
  }

  getPasswordInput() {
    return cy.get('#f2');
  }

  getShowPasswordToggle() {
    return cy.get('button.pw-eye');
  }

  getSubmitButton() {
    return cy.contains('button[type="submit"]', 'Sign in');
  }

  getForgotPasswordLink() {
    return cy.get('a[href="/forgot"]');
  }

  getSignupLink() {
    return cy.get('a[href="/signup"]');
  }

  fillEmail(email) {
    this.getEmailInput().should('be.visible').clear().type(email);
    return this;
  }

  fillPassword(password) {
    this.getPasswordInput().should('be.visible').clear().type(password, { log: false });
    return this;
  }

  submit() {
    this.getSubmitButton().click();
    return this;
  }

  login(email, password) {
    this.fillEmail(email);
    this.fillPassword(password);
    this.submit();
    return this;
  }
}

export default new LoginPage();
