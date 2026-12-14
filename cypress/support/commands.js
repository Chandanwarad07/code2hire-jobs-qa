import { qaMonitorState } from './errorMonitor';

// Custom Cypress commands for Code2Hire QA Automation

Cypress.Commands.add('loginAsAdmin', (email, password) => {
  const performLogin = (userEmail, userPass) => {
    cy.intercept('POST', '/api/auth/login').as('loginReq');
    cy.visit('/login?next=%2Fadmin%2Fjobs');
    cy.get('#f1').should('be.visible').clear().type(userEmail);
    cy.get('#f2').should('be.visible').clear().type(userPass, { log: false });
    cy.contains('button[type="submit"]', 'Sign in').click();
    cy.wait('@loginReq').its('response.statusCode').should('eq', 200);
    cy.url().should('include', '/admin/jobs');
  };

  if (email && password) {
    performLogin(email, password);
  } else {
    cy.env(['adminEmail', 'adminPassword']).then(({ adminEmail, adminPassword }) => {
      performLogin(email || adminEmail, password || adminPassword);
    });
  }
});

Cypress.Commands.add('loginWithSession', () => {
  cy.env(['adminEmail', 'adminPassword']).then(({ adminEmail, adminPassword }) => {
    cy.session(['admin-session', adminEmail], () => {
      cy.loginAsAdmin(adminEmail, adminPassword);
      cy.get('table.tbl tbody tr td b', { timeout: 15000 }).should('exist');
    });
  });
});

Cypress.Commands.add('loginAsRecruiter', (email, password) => {
  const performLogin = (userEmail, userPass) => {
    cy.intercept('POST', '/api/auth/login').as('recruiterLogin');
    cy.visit('/login');
    cy.get('input[type="email"], #f1').first().should('be.visible').clear().type(userEmail);
    cy.get('input[type="password"], #f2').first().should('be.visible').clear().type(userPass, { log: false });
    cy.contains('button[type="submit"]', 'Sign in').click();
    cy.wait('@recruiterLogin').its('response.statusCode').should('eq', 200);
    cy.url().should('include', '/app/');
  };

  if (email && password) {
    performLogin(email, password);
  } else {
    cy.env(['rahulEmail', 'rahulPassword']).then(({ rahulEmail, rahulPassword }) => {
      performLogin(rahulEmail, rahulPassword);
    });
  }
});

Cypress.Commands.add('enterCompanySupportAccess', (companyIndex = 0) => {
  cy.intercept('GET', '/api/platform/companies*').as('getCompanies');
  cy.visit('/admin/companies');
  cy.wait('@getCompanies').its('response.statusCode').should('eq', 200);
  cy.get('table.tbl tbody tr').eq(companyIndex).click();
  cy.url().should('match', /\/admin\/companies\/\d+/);
  cy.contains('button', 'Open support access').should('be.visible').click();
  cy.url().should('include', '/app/');
  cy.get('div.chip.warn').should('contain.text', 'Support access');
});

Cypress.Commands.add('allowNegativeApiErrors', (allowed = true) => {
  qaMonitorState.allowApiErrors = allowed;
});

Cypress.Commands.add('allowConsoleErrors', (allowed = true) => {
  qaMonitorState.allowConsoleErrors = allowed;
});

/**
 * Checks whether a target element's bounding box overlaps with the floating "Ask Hira" FAB
 * or gets clipped under the sticky header (`header.top`). Logs findings via cy.task.
 */
Cypress.Commands.add('auditUiGeometry', (selector, label, contextStep) => {
  const findings = [];
  cy.window()
    .then((win) => {
      const doc = win.document;
      const targets = Cypress.$(doc).find(selector).toArray();
      if (!targets.length) return;

      const askHira = doc.querySelector('button.ask-fab');
      const stickyHeader = doc.querySelector('header.top');
      const hiraRect = askHira ? askHira.getBoundingClientRect() : null;
      const headerRect = stickyHeader ? stickyHeader.getBoundingClientRect() : null;

      targets.forEach((el, idx) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;

        if (hiraRect && hiraRect.width > 0 && hiraRect.height > 0) {
          const overlapsHira = !(
            r.right <= hiraRect.left ||
            r.left >= hiraRect.right ||
            r.bottom <= hiraRect.top ||
            r.top >= hiraRect.bottom
          );
          if (overlapsHira) {
            findings.push({
              type: 'UI_OVERLAP_ASK_HIRA',
              step: contextStep,
              element: `${label} [${idx}]`,
              targetRect: { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom) },
              hiraRect: { left: Math.round(hiraRect.left), top: Math.round(hiraRect.top), right: Math.round(hiraRect.right), bottom: Math.round(hiraRect.bottom) },
            });
          }
        }

        if (headerRect && headerRect.height > 0) {
          const inVerticalViewport = r.bottom > 0 && r.top < win.innerHeight;
          const clippedByHeader = inVerticalViewport && r.top < headerRect.bottom && r.bottom > headerRect.top;
          if (clippedByHeader) {
            findings.push({
              type: 'HEADER_CLIPPING',
              step: contextStep,
              element: `${label} [${idx}]`,
              targetRect: { top: Math.round(r.top), bottom: Math.round(r.bottom) },
              headerBottom: Math.round(headerRect.bottom),
            });
          }
        }
      });
    })
    .then(() => {
      if (findings.length > 0) {
        cy.wrap(findings).each((f) => cy.task('recordE2EFinding', f));
      }
    });
});
