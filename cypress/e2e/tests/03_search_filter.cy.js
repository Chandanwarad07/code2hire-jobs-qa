import AdminJobsPage from '../pages/AdminJobsPage';

describe('Module 3: Search & Filter (/admin/jobs)', () => {
  beforeEach(() => {
    cy.loginWithSession();
    AdminJobsPage.visit();
    AdminJobsPage.getTable().find('tbody tr td b', { timeout: 15000 }).should('exist');
  });

  context('Keyword Search Behavior', () => {
    it('filters jobs by valid keyword from an existing listing and resets via Clear search', () => {
      AdminJobsPage.getTableRows()
        .first()
        .find('td b')
        .invoke('text')
        .then((firstTitle) => {
          const keyword = firstTitle.trim().split(/\s+/)[0];
          expect(keyword).to.not.be.empty;

          AdminJobsPage.search(keyword);
          AdminJobsPage.getTableRows().should('have.length.greaterThan', 0);
          AdminJobsPage.getClearSearchButton().should('be.visible');
          AdminJobsPage.getClearFiltersButton().should('be.visible');

          cy.intercept('GET', '/api/platform/jobs*').as('clearSearchReq');
          AdminJobsPage.getClearSearchButton().click();
          cy.wait('@clearSearchReq').its('response.statusCode').should('eq', 200);
          AdminJobsPage.getSearchInput().should('have.value', '');
        });
    });

    it('renders empty state when search matches zero jobs', () => {
      AdminJobsPage.search('ZZZ_NONEXISTENT_QA_JOB_99999');
      AdminJobsPage.getEmptyState().should('be.visible');
      AdminJobsPage.getEmptyState().should('contain.text', 'Nothing matches');
      AdminJobsPage.getEmptyState().should('contain.text', 'Try a different search or clear filters.');
    });
  });

  context('Security & Edge Case Inputs (SQLi, XSS, Special Characters)', () => {
    it('handles SQL injection payload safely without 500 error or injection', () => {
      const sqli = "' OR 1=1 --";
      cy.intercept('GET', '/api/platform/jobs*').as('sqliSearch');
      AdminJobsPage.getSearchInput().clear().type(sqli);
      cy.wait('@sqliSearch').then((interception) => {
        expect(interception.response.statusCode).to.eq(200);
      });
      AdminJobsPage.getEmptyState().should('be.visible');
    });

    it('escapes XSS payload safely without executing script', () => {
      const xss = '<script>window.__xssTriggered=true</script>';
      cy.intercept('GET', '/api/platform/jobs*').as('xssSearch');
      AdminJobsPage.getSearchInput().clear().type(xss, { parseSpecialCharSequences: false });
      cy.wait('@xssSearch').its('response.statusCode').should('eq', 200);
      cy.window().then((win) => {
        expect(win.__xssTriggered).to.be.undefined;
      });
      cy.get('table.tbl script').should('not.exist');
    });

    it('handles URL-reserved and wildcard special characters safely', () => {
      const special = '% _ & ? # @!';
      cy.intercept('GET', '/api/platform/jobs*').as('specialSearch');
      AdminJobsPage.getSearchInput().clear().type(special);
      cy.wait('@specialSearch').its('response.statusCode').should('eq', 200);
    });
  });

  context('Status Filter & Combined Reset Behavior', () => {
    const statusMap = [
      { value: 'live', label: 'Live' },
      { value: 'draft', label: 'Draft' },
      { value: 'pending_approval', label: 'Awaiting approval' },
      { value: 'closed', label: 'Closed' },
    ];

    statusMap.forEach(({ value, label }) => {
      it(`filters jobs by status="${value}" (${label})`, () => {
        cy.intercept('GET', `/api/platform/jobs*status=${value}*`).as('statusFilterReq');
        AdminJobsPage.getStatusSelect().select(value);
        cy.wait('@statusFilterReq').its('response.statusCode').should('eq', 200);

        cy.get('main, body').should(($root) => {
          const isEmpty = $root.find('div.empty').length > 0;
          const chips = $root.find('table.tbl tbody tr span.chip');
          expect(
            isEmpty || chips.length > 0,
            'Expected either filtered job rows or empty state'
          ).to.be.true;
          if (!isEmpty) {
            chips.each((_, chip) => {
              expect(chip.textContent.trim()).to.include(label);
            });
          }
        });
      });
    });

    it('combines search + status filter and resets all filters via Clear filters button', () => {
      AdminJobsPage.selectStatus('live');
      AdminJobsPage.search('Developer');
      AdminJobsPage.getClearFiltersButton().should('be.visible');

      cy.intercept('GET', '/api/platform/jobs*').as('resetAllReq');
      AdminJobsPage.getClearFiltersButton().click();
      cy.wait('@resetAllReq').then((interception) => {
        expect(interception.response.statusCode).to.eq(200);
        expect(interception.request.url).to.not.include('q=Developer');
        expect(interception.request.url).to.not.include('status=live');
      });

      AdminJobsPage.getSearchInput().should('have.value', '');
      AdminJobsPage.getStatusSelect().should('have.value', '');
    });
  });
});
