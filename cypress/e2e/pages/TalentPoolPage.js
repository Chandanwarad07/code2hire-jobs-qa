class TalentPoolPage {
  visit() {
    cy.intercept('GET', '/api/talent-pool*').as('getTalentPool');
    cy.visit('/app/talent');
    cy.url().should('include', '/app/talent');
    return this;
  }

  getSearchInput() {
    return cy.get('input[aria-label="Search"][placeholder*="Search"]');
  }

  getTableRows() {
    return cy.get('table.tbl tbody tr');
  }

  getRowCheckboxByName(name) {
    return cy
      .contains('table.tbl tbody tr', name)
      .find('input[type="checkbox"][aria-label="Select row"]');
  }

  getAddToJobButton() {
    return cy.contains('button', 'Add to a job');
  }

  getAssignModal() {
    return cy.get('div.modal[role="dialog"]');
  }

  getLiveJobSelect() {
    return this.getAssignModal().contains('label', 'Live job').parent().find('select.select');
  }

  getAssignConfirmButton() {
    return this.getAssignModal().find('div.modal-f').contains('button.btn.primary', 'Add');
  }
}

export default new TalentPoolPage();
