import LoginPage from '../pages/LoginPage';
import AdminJobsPage from '../pages/AdminJobsPage';

describe('Module 1: Authentication & Session Handling', () => {
  context('Unauthorized Access & Redirects', () => {
    it('redirects unauthenticated users from /admin/jobs to /login with next parameter', () => {
      cy.clearCookies();
      cy.clearLocalStorage();
      cy.visit('/admin/jobs');
      cy.url().should('include', '/login');
      cy.url().should('include', 'next=%2Fadmin%2Fjobs');
      LoginPage.getEmailInput().should('be.visible');
      LoginPage.getPasswordInput().should('be.visible');
    });

    it('rejects unauthenticated API request to /api/platform/jobs with 401', () => {
      cy.clearCookies();
      cy.request({
        method: 'GET',
        url: '/api/platform/jobs',
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status).to.be.oneOf([401, 403]);
      });
    });
  });

  context('Login Form Validation & UI Controls', () => {
    beforeEach(() => {
      cy.clearCookies();
      cy.clearLocalStorage();
      LoginPage.visit('/admin/jobs');
    });

    it('toggles password visibility when clicking the eye icon', () => {
      LoginPage.fillPassword('SamplePass123');
      LoginPage.getPasswordInput().should('have.attr', 'type', 'password');
      LoginPage.getShowPasswordToggle().click();
      LoginPage.getPasswordInput().should('have.attr', 'type', 'text');
      LoginPage.getShowPasswordToggle().click();
      LoginPage.getPasswordInput().should('have.attr', 'type', 'password');
    });

    it('clears email input when clear button is clicked', () => {
      LoginPage.fillEmail('test@example.com');
      LoginPage.getEmailInput().should('have.value', 'test@example.com');
      LoginPage.getEmailInput()
        .parent()
        .find('button')
        .first()
        .click();
      LoginPage.getEmailInput().should('have.value', '');
    });

    it('prevents sign in and shows validation when submitting empty fields', () => {
      cy.allowNegativeApiErrors(true);
      LoginPage.submit();
      cy.url().should('include', '/login');
      cy.get('body').then(($body) => {
        const hasValidation =
          $body.find('.field-err, .err, .alert, [role="alert"], input:invalid').length > 0;
        expect(hasValidation, 'Expected validation error or invalid input state').to.be.true;
      });
    });

    it('shows error message on invalid credentials without granting access', () => {
      cy.allowNegativeApiErrors(true);
      cy.allowConsoleErrors(true);
      cy.intercept('POST', '/api/auth/login').as('failedLogin');

      LoginPage.login('super@code2hire.ai', 'WrongPassword!999');
      cy.wait('@failedLogin').its('response.statusCode').should('be.within', 400, 499);
      cy.url().should('include', '/login');
      cy.get('body').should(($body) => {
        const text = $body.text().toLowerCase();
        expect(
          text.includes('invalid') ||
            text.includes('incorrect') ||
            text.includes('wrong') ||
            text.includes('failed') ||
            $body.find('[role="alert"], .err, .alert').length > 0
        ).to.be.true;
      });
    });

    it('exposes Forgot password and Create a free profile links', () => {
      LoginPage.getForgotPasswordLink().should('be.visible').and('have.attr', 'href', '/forgot');
      LoginPage.getSignupLink().should('be.visible').and('have.attr', 'href', '/signup');
    });
  });

  context('Valid Authentication, Session Persistence & Sign Out', () => {
    it('logs in with valid superadmin credentials and loads /admin/jobs', () => {
      cy.intercept('GET', '/api/inbox/notifications*').as('notifications');
      cy.intercept('GET', '/api/platform/jobs*').as('platformJobs');

      cy.loginAsAdmin();
      cy.wait('@notifications').its('response.statusCode').should('eq', 200);
      cy.wait('@platformJobs').its('response.statusCode').should('eq', 200);
      AdminJobsPage.getTable().should('be.visible');
    });

    it('persists authenticated session across page reload', () => {
      cy.loginAsAdmin();
      AdminJobsPage.getTableRows().should('have.length.greaterThan', 0);

      cy.intercept('GET', '/api/platform/jobs*').as('jobsAfterReload');
      cy.reload();
      cy.wait('@jobsAfterReload').its('response.statusCode').should('eq', 200);
      cy.url().should('include', '/admin/jobs');
      AdminJobsPage.getTable().should('be.visible');
    });

    it('signs out cleanly via user menu confirmation modal and revokes access to /admin/jobs', () => {
      cy.loginAsAdmin();
      AdminJobsPage.getUserMenuButton().click();
      AdminJobsPage.getUserMenuPopover().should('be.visible');
      AdminJobsPage.getUserMenuPopover().contains('button', 'Sign out').click();

      // Confirm in "Sign out?" modal
      cy.contains('button', 'Sign Out').should('be.visible').click();
      cy.location('pathname', { timeout: 15000 }).should('not.include', '/admin/jobs');

      cy.visit('/admin/jobs');
      cy.location('pathname', { timeout: 15000 }).should('include', '/login');
    });
  });
});
