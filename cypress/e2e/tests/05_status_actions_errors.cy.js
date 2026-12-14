import AdminJobsPage from '../pages/AdminJobsPage';
import CompanySupportPage from '../pages/CompanySupportPage';
import JobDetailPage from '../pages/JobDetailPage';

describe('Module 5: Status Toggles, Actions, Modals & Global Error Audit', () => {
  context('Header Popovers & Support Access Exit Flow', () => {
    beforeEach(() => {
      cy.loginWithSession();
      AdminJobsPage.visit();
    });

    it('opens Notifications dialog from top header cleanly', () => {
      AdminJobsPage.getNotificationsButton().click();
      AdminJobsPage.getNotificationsDialog().should('be.visible');
    });

    it('enters and exits company support access cleanly', () => {
      cy.enterCompanySupportAccess(0);
      CompanySupportPage.getSupportBanner().should('be.visible');
      CompanySupportPage.exitSupportAccess();
      cy.url().should('include', '/admin');
    });
  });

  context('Company Jobs Filters, Job Detail Sub-tabs & Stage Filter Cards', () => {
    beforeEach(() => {
      cy.loginWithSession();
      cy.enterCompanySupportAccess(0);
      CompanySupportPage.visitCompanyJobs();
    });

    it('filters company jobs by Only mine and Archived status', () => {
      cy.intercept('GET', '/api/jobs*').as('jobsFilter');
      CompanySupportPage.getOnlyMineCheckbox().check({ force: true });
      cy.wait('@jobsFilter').its('response.statusCode').should('eq', 200);

      CompanySupportPage.getStatusSelect().select('archived');
      cy.wait('@jobsFilter').then((interception) => {
        expect(interception.request.url).to.include('status=archived');
        expect(interception.response.statusCode).to.eq(200);
      });
    });

    it('loads all 6 job detail sub-tabs without console or API errors', () => {
      CompanySupportPage.getTableRows().first().click();
      cy.url().should('match', /\/app\/jobs\/\d+/);

      const tabs = [
        'Candidates',
        'Rounds and rules',
        'Interview questions',
        'Job settings',
        'Team',
        'About the job',
      ];
      tabs.forEach((tabName) => {
        JobDetailPage.getTab(tabName).click();
        JobDetailPage.getTab(tabName).should('have.attr', 'aria-selected', 'true');
      });
    });

    it('opens Add Candidate modal and Ask Hira dialog cleanly', () => {
      CompanySupportPage.getAddCandidateHeaderButton().click();
      JobDetailPage.getAddCandidateModal().should('be.visible');
      JobDetailPage.getAddCandidateModal().contains('button', 'Cancel').click();
      JobDetailPage.getAddCandidateModal().should('not.exist');

      cy.intercept('GET', '/api/assistant/history*').as('assistantHistory');
      CompanySupportPage.getAskHiraFab().click();
      cy.wait('@assistantHistory').its('response.statusCode').should('eq', 200);
      cy.get('input[aria-label="Ask Hira a question"]').should('be.visible');
    });
  });

  context('Status Toggles & Archive Error Handling (Stubbed APIs)', () => {
    beforeEach(() => {
      cy.loginWithSession();
      cy.enterCompanySupportAccess(0);
      CompanySupportPage.visitCompanyJobs();
      CompanySupportPage.getTableRows().first().click();
      cy.url().should('match', /\/app\/jobs\/\d+/);
    });

    it('shows error feedback if Close job API returns HTTP 500 without unhandled rejection', () => {
      cy.allowNegativeApiErrors(true);
      cy.allowConsoleErrors(true);
      let uncaughtCount = 0;
      cy.on('uncaught:exception', () => {
        uncaughtCount += 1;
        return false;
      });

      cy.intercept('POST', '/api/jobs/**/close*', {
        statusCode: 500,
        body: { detail: 'Unable to close job' },
      }).as('closeJob500');
      cy.intercept('PATCH', '/api/jobs/*', {
        statusCode: 500,
        body: { detail: 'Unable to close job' },
      }).as('patchClose500');

      JobDetailPage.getCloseJobButton().click();
      cy.wait('@closeJob500');

      cy.get('body').should(($body) => {
        const txt = $body.text().toLowerCase();
        expect(
          txt.includes('error') ||
            txt.includes('unable') ||
            txt.includes('something went wrong') ||
            $body.find('[role="alert"], .err, .toast').length > 0
        ).to.be.true;
      });

      cy.then(() => {
        expect(
          uncaughtCount,
          'BUG: Close job 500 triggers an unhandled Promise rejection in application code'
        ).to.eq(0);
      });
    });

    it('handles Archive action confirmation and stubbed 500 failure safely', () => {
      cy.allowNegativeApiErrors(true);
      cy.allowConsoleErrors(true);
      let uncaughtCount = 0;
      cy.on('uncaught:exception', () => {
        uncaughtCount += 1;
        return false;
      });

      cy.intercept('POST', '/api/jobs/**/archive*', {
        statusCode: 500,
        body: { detail: 'Archive failed' },
      }).as('archive500');
      cy.intercept('DELETE', '/api/jobs/*', {
        statusCode: 500,
        body: { detail: 'Archive failed' },
      }).as('delete500');
      cy.intercept('PATCH', '/api/jobs/*', {
        statusCode: 500,
        body: { detail: 'Archive failed' },
      }).as('patchArchive500');

      JobDetailPage.getArchiveButton().click();
      cy.get('body').then(($body) => {
        const confirmBtn = $body.find('div[role="alertdialog"] button, div.modal button').filter((_, el) =>
          /archive|confirm|yes|delete/i.test(el.textContent || '')
        );
        if (confirmBtn.length > 0) {
          cy.wrap(confirmBtn.first()).click();
        }
      });

      cy.get('body').should(($body) => {
        const txt = $body.text().toLowerCase();
        expect(
          txt.includes('error') ||
            txt.includes('failed') ||
            txt.includes('something went wrong') ||
            $body.find('[role="alert"], .err, .toast').length > 0
        ).to.be.true;
      });

      cy.then(() => {
        expect(
          uncaughtCount,
          'BUG: Archive 500 triggers an unhandled Promise rejection in application code'
        ).to.eq(0);
      });
    });
  });

  context('Cross-Module Console & Network Error Sweep', () => {
    it('audits primary admin routes for zero console.error, uncaught exceptions, and 4xx/5xx APIs', () => {
      cy.loginWithSession();
      const routes = ['/admin/jobs', '/admin/companies', '/admin/rounds', '/admin/reports', '/admin/users'];
      routes.forEach((route) => {
        cy.visit(route);
        cy.get('main, table.tbl, h1, h2', { timeout: 15000 }).should('exist');
      });
    });
  });
});
