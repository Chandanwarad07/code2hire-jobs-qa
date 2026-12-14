class CompanySupportPage {
  visitCompanies() {
    cy.intercept('GET', '/api/platform/companies*').as('getCompanies');
    cy.visit('/admin/companies');
    cy.wait('@getCompanies');
    return this;
  }

  openCompanyByRow(index = 0) {
    cy.get('table.tbl tbody tr').eq(index).click();
    cy.url().should('match', /\/admin\/companies\/\d+/);
    return this;
  }

  openSupportAccess() {
    cy.contains('button', 'Open support access').should('be.visible').click();
    cy.url().should('include', '/app/');
    return this;
  }

  getSupportBanner() {
    return cy.get('div.chip.warn');
  }

  exitSupportAccess() {
    cy.get('button[aria-label="Exit support access"]').click();
    cy.url().should('include', '/admin');
    return this;
  }

  visitCompanyJobs() {
    cy.intercept('GET', '/api/jobs*').as('getCompanyJobs');
    cy.visit('/app/jobs');
    cy.wait('@getCompanyJobs');
    return this;
  }

  getNewJobButton() {
    return cy.contains('button', 'New job with Hira');
  }

  getOnlyMineCheckbox() {
    return cy.contains('label', 'Only mine').find('input[type="checkbox"]');
  }

  getStatusSelect() {
    return cy.get('select[aria-label="Status"]');
  }

  getSearchInput() {
    return cy.get('input[aria-label="Search"]');
  }

  getTableRows() {
    return cy.get('table.tbl tbody tr');
  }

  getAddCandidateHeaderButton() {
    return cy.get('button[aria-label="Add candidate"]');
  }

  getAskHiraFab() {
    return cy.get('button.ask-fab');
  }
}

export default new CompanySupportPage();
