class AdminJobsPage {
  visit() {
    cy.intercept('GET', '/api/platform/jobs*').as('getPlatformJobs');
    cy.visit('/admin/jobs');
    cy.wait('@getPlatformJobs');
    return this;
  }

  getSidebar() {
    return cy.get('aside[aria-label="Main navigation"]');
  }

  getSidebarLinks() {
    return this.getSidebar().find('a');
  }

  getVersionBadge() {
    return cy.get('header.top span.version-tag');
  }

  getNotificationsButton() {
    return cy.get('header.top button[aria-label="Notifications"]');
  }

  getNotificationsDialog() {
    return cy.get('div.pop-menu[role="dialog"][aria-label="Notifications"]');
  }

  getUserMenuButton() {
    return cy.get('header.top button.user-chip[aria-haspopup="menu"]');
  }

  getUserMenuPopover() {
    return cy.get('div.pop-menu.user-pop[role="menu"]');
  }

  getSearchInput() {
    return cy.get('div.tbl-bar input[aria-label="Search"]');
  }

  getClearSearchButton() {
    return cy.get('button[aria-label="Clear search"]');
  }

  getStatusSelect() {
    return cy.get('div.tbl-bar select[aria-label="Status"]');
  }

  getClearFiltersButton() {
    return cy.contains('div.tbl-bar button', 'Clear filters');
  }

  getDensityToggleButton() {
    return cy.get('button[title="Row density"]');
  }

  getColumnsButton() {
    return cy.contains('div.tbl-bar button', 'Columns');
  }

  getTable() {
    return cy.get('table.tbl');
  }

  getTableHeaders() {
    return cy.get('table.tbl thead th');
  }

  getTableRows() {
    return cy.get('table.tbl tbody tr');
  }

  getEmptyState() {
    return cy.get('div.empty');
  }

  getRowsPerPageSelect() {
    return cy.get('select[aria-label="Rows per page"]');
  }

  getPager() {
    return cy.get('div.pager');
  }

  getPrevPageButton() {
    return cy.get('button[aria-label="Previous page"]');
  }

  getNextPageButton() {
    return cy.get('button[aria-label="Next page"]');
  }

  getFooter() {
    return cy.get('footer');
  }

  search(term) {
    cy.intercept('GET', '/api/platform/jobs*').as('searchJobs');
    this.getSearchInput().clear().type(term);
    cy.wait('@searchJobs');
    return this;
  }

  selectStatus(statusValue) {
    cy.intercept('GET', '/api/platform/jobs*').as('filterStatus');
    this.getStatusSelect().select(statusValue);
    cy.wait('@filterStatus');
    return this;
  }

  sortByColumn(columnTitle) {
    cy.intercept('GET', '/api/platform/jobs*').as('sortJobs');
    cy.contains('table.tbl thead th.sortable', columnTitle).click();
    return cy.wait('@sortJobs');
  }

  changeRowsPerPage(size) {
    cy.intercept('GET', '/api/platform/jobs*').as('resizeJobs');
    this.getRowsPerPageSelect().select(String(size));
    return cy.wait('@resizeJobs');
  }

  clickNextPage() {
    cy.intercept('GET', '/api/platform/jobs*').as('nextPageJobs');
    this.getNextPageButton().click();
    return cy.wait('@nextPageJobs');
  }

  clickPrevPage() {
    cy.intercept('GET', '/api/platform/jobs*').as('prevPageJobs');
    this.getPrevPageButton().click();
    return cy.wait('@prevPageJobs');
  }
}

export default new AdminJobsPage();
