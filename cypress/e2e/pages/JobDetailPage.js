class JobDetailPage {
  visitJob(jobId) {
    cy.intercept('GET', `/api/jobs/${jobId}`).as('getJobDetail');
    cy.visit(`/app/jobs/${jobId}`);
    cy.wait('@getJobDetail');
    return this;
  }

  getBackButton() {
    return cy.contains('button', 'Back');
  }

  getCopyInviteLinkButton() {
    return cy.contains('button', 'Copy invite link');
  }

  getCloseJobButton() {
    return cy.contains('button', 'Close job');
  }

  getEditJobButton() {
    return cy.contains('button', 'Edit job');
  }

  getDuplicateButton() {
    return cy.contains('button', 'Duplicate');
  }

  getArchiveButton() {
    return cy.contains('button', 'Archive');
  }

  getTab(tabName) {
    return cy.contains('[role="tablist"] [role="tab"]', tabName);
  }

  getAllTabs() {
    return cy.get('[role="tablist"] [role="tab"]');
  }

  // Pipeline & Invite to next round
  getCandidateRowByName(name) {
    return cy.contains('table.tbl tbody tr', name);
  }

  getCandidateCheckboxByName(name) {
    return this.getCandidateRowByName(name).find('input[type="checkbox"][aria-label="Select row"]');
  }

  getInviteToNextRoundButton() {
    return cy.contains('button', 'Invite to next round');
  }

  getInviteModal() {
    return cy.get('div.modal[role="dialog"]');
  }

  getInviteRoundSelect() {
    return this.getInviteModal().contains('label', /^Round$/).parent().find('select.select');
  }

  getInviteInterviewerSelect() {
    return this.getInviteModal().contains('label', 'Interviewer').parent().find('select.select');
  }

  getInviteWhenInput() {
    return this.getInviteModal().contains('label', 'When').parent().find('input[type="datetime-local"]');
  }

  getSendInvitesButton() {
    return this.getInviteModal().find('div.modal-f').contains('button.btn.primary', 'Send invites');
  }

  // Edit Job Modal
  getEditModal() {
    return cy.get('div.modal[role="dialog"]');
  }

  getEditModalCloseButton() {
    return this.getEditModal().find('button[aria-label="Close"]');
  }

  getEditModalCancelButton() {
    return this.getEditModal().contains('button', 'Cancel');
  }

  getEditModalSaveButton() {
    return this.getEditModal().contains('button', 'Save changes');
  }

  getDiscardAlertDialog() {
    return cy.get('div[role="alertdialog"]');
  }

  // Add Candidate Modal
  getAddCandidateModal() {
    return cy.get('div.modal[role="dialog"]');
  }
}

export default new JobDetailPage();
