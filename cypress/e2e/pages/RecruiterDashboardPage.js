class RecruiterDashboardPage {
  getGreetingHeading() {
    return cy.get('h1');
  }

  getNewJobWithHiraButton() {
    return cy.contains('button', 'New job with Hira');
  }

  getSidebarLink(label) {
    return cy.contains('aside a, nav a', label);
  }

  getHeaderAddCandidateButton() {
    return cy.contains('header button', '+ Add candidate');
  }

  getAskHiraFab() {
    return cy.get('button.ask-fab');
  }

  getStickyHeader() {
    return cy.get('header.top');
  }
}

export default new RecruiterDashboardPage();
