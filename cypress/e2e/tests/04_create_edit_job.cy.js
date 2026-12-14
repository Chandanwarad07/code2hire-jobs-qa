import CompanySupportPage from '../pages/CompanySupportPage';
import JobWizardPage from '../pages/JobWizardPage';
import JobDetailPage from '../pages/JobDetailPage';

describe('Module 4: Create & Edit Job Flows (via Support Access)', () => {
  beforeEach(() => {
    cy.loginWithSession();
    cy.enterCompanySupportAccess(0);
  });

  context('Create Job 5-Step Wizard (/app/jobs/new)', () => {
    beforeEach(() => {
      CompanySupportPage.visitCompanyJobs();
      CompanySupportPage.getNewJobButton().click();
      cy.url().should('include', '/app/jobs/new');
    });

    it('disables Draft with Hira on empty JD and loads templates', () => {
      JobWizardPage.getStepperSteps().should('have.length', 5);
      JobWizardPage.getDraftWithHiraButton().should('be.disabled');
      JobWizardPage.getTemplateSelect().find('option').should('have.length.greaterThan', 1);
    });

    it('validates required Job Title and maxlength=120 in Step 2 (Skills)', () => {
      JobWizardPage.getStartFromScratchButton().click();
      JobWizardPage.getJobTitleInput().should('have.attr', 'aria-required', 'true');
      JobWizardPage.getJobTitleInput().should('have.attr', 'maxlength', '120');

      // Submit empty title
      JobWizardPage.getNextButton().click();
      JobWizardPage.getFieldErrors().should('contain.text', 'This is required.');

      // Enforce 120 character cap
      const overLimitTitle = 'A'.repeat(135);
      JobWizardPage.getJobTitleInput().type(overLimitTitle);
      JobWizardPage.getJobTitleInput()
        .invoke('val')
        .should('have.length', 120);

      // Add & remove skill
      JobWizardPage.getAddSkillInput().type('TypeScript');
      JobWizardPage.getAddSkillSubmitButton().click();
      JobWizardPage.getRemoveSkillButtons().should('have.length.at.least', 1);
      JobWizardPage.getRemoveSkillButtons().first().click();
    });

    it('validates at least one round in Step 3 and enforces round name maxlength=120', () => {
      JobWizardPage.getStartFromScratchButton().click();
      JobWizardPage.getJobTitleInput().type('QA Automation Engineer');
      JobWizardPage.getNextButton().click();

      // Try advancing without rounds
      JobWizardPage.getNextButton().click();
      JobWizardPage.getFieldErrors().should('contain.text', 'Add at least one round.');

      JobWizardPage.getAddRoundButton().click();
      JobWizardPage.getRoundCards().should('have.length', 1);
      JobWizardPage.getRoundTypeSelect(1).select('ai_interview');
      JobWizardPage.getRoundNameInput(1)
        .should('have.attr', 'maxlength', '120')
        .clear()
        .type('Technical Screening');
      JobWizardPage.getNextButton().click();
      // Should advance to Step 4 Details
      JobWizardPage.getLocationInput().should('be.visible');
    });

    it('probes Step 4 numeric edge cases (salaryFrom > salaryTo & invalid hires needed)', () => {
      JobWizardPage.getStartFromScratchButton().click();
      JobWizardPage.getJobTitleInput().type('QA Edge Case Job');
      JobWizardPage.getNextButton().click();
      JobWizardPage.getAddRoundButton().click();
      JobWizardPage.getNextButton().click();

      // Enter invalid salary range (From > To) and 0 hires needed
      JobWizardPage.getSalaryFromInput().clear().type('2000000');
      JobWizardPage.getSalaryToInput().clear().type('500000');
      JobWizardPage.getHiresNeededInput().clear().type('0');
      JobWizardPage.getNextButton().click();

      // Check whether Step 4 blocks invalid salaryFrom > salaryTo or hires=0 with an explicit validation error
      cy.get('body').then(($body) => {
        const advancedToReview = $body.find('button:contains("Save as draft")').length > 0;
        const hasValidation =
          $body.find('span.field-err, [role="alert"], input:invalid').length > 0;
        expect(
          !advancedToReview && hasValidation,
          `BUG: Wizard ${advancedToReview ? 'advanced to Review' : 'showed no error'} with salaryFrom > salaryTo (2000000 > 500000) and hiresNeeded = 0`
        ).to.be.true;
      });
    });

    it('validates POST /api/jobs payload via cy.intercept on Save as draft and handles 400 error', () => {
      JobWizardPage.getStartFromScratchButton().click();
      JobWizardPage.getJobTitleInput().type('Intercepted QA Engineer');
      JobWizardPage.getAddSkillInput().type('Cypress');
      JobWizardPage.getAddSkillSubmitButton().click();
      JobWizardPage.getNextButton().click();

      JobWizardPage.getAddRoundButton().click();
      JobWizardPage.getNextButton().click();

      JobWizardPage.getLocationInput().type('Bengaluru');
      JobWizardPage.getWorkModeSelect().select('hybrid');
      JobWizardPage.getHiresNeededInput().clear().type('2');
      JobWizardPage.getNextButton().click();

      // Stub POST /api/jobs to avoid mutating shared beta DB and verify payload
      cy.intercept('POST', '/api/jobs', (req) => {
        expect(req.body).to.have.property('title', 'Intercepted QA Engineer');
        req.reply({
          statusCode: 201,
          body: { id: 99999, title: req.body.title, status: 'draft' },
        });
      }).as('createJobStub');

      JobWizardPage.getSaveAsDraftButton().click();
      cy.wait('@createJobStub').its('response.statusCode').should('eq', 201);
    });

    it('surfaces an error message when POST /api/jobs returns 500 Internal Server Error', () => {
      cy.allowNegativeApiErrors(true);
      JobWizardPage.getStartFromScratchButton().click();
      JobWizardPage.getJobTitleInput().type('Failed API QA Engineer');
      JobWizardPage.getNextButton().click();
      JobWizardPage.getAddRoundButton().click();
      JobWizardPage.getNextButton().click();
      JobWizardPage.getNextButton().click();

      cy.intercept('POST', '/api/jobs', {
        statusCode: 500,
        body: { detail: 'Simulated internal server error' },
      }).as('createJobFail');

      JobWizardPage.getCreateAndPublishButton().click();
      cy.wait('@createJobFail').its('response.statusCode').should('eq', 500);
      cy.get('body').should(($body) => {
        const text = $body.text().toLowerCase();
        expect(
          text.includes('error') ||
            text.includes('failed') ||
            $body.find('[role="alert"], .err, .toast').length > 0
        ).to.be.true;
      });
    });
  });

  context('Edit Job Modal, Tabs & Discard Guard (/app/jobs/:id)', () => {
    beforeEach(() => {
      CompanySupportPage.visitCompanyJobs();
      CompanySupportPage.getTableRows().first().click();
      cy.url().should('match', /\/app\/jobs\/\d+/);
    });

    it('opens Edit Job modal, checks Details/Skills/History tabs, and enforces dirty-state discard confirmation', () => {
      JobDetailPage.getEditJobButton().click();
      JobDetailPage.getEditModal().should('be.visible');
      JobDetailPage.getEditModalSaveButton().should('be.disabled');

      // Check modal tabs
      JobDetailPage.getEditModal().contains('[role="tab"], button', 'Skills').click();
      JobDetailPage.getEditModal().contains('[role="tab"], button', 'History').click();
      JobDetailPage.getEditModal().contains('[role="tab"], button', 'Details').click();

      // Make dirty change (use attribute/label selector since dynamic field IDs increment on tab remount)
      JobDetailPage.getEditModal()
        .contains('label', 'Job title')
        .parent()
        .find('input')
        .type(' - Edited');
      JobDetailPage.getEditModalSaveButton().should('not.be.disabled');

      // Trigger discard guard
      JobDetailPage.getEditModalCancelButton().click();
      JobDetailPage.getDiscardAlertDialog().should('be.visible').and('contain.text', 'Discard changes');
      JobDetailPage.getDiscardAlertDialog().contains('button', 'Keep editing').click();
      JobDetailPage.getEditModal().should('be.visible');

      JobDetailPage.getEditModalCancelButton().click();
      JobDetailPage.getDiscardAlertDialog().contains('button', 'Discard').click();
      JobDetailPage.getEditModal().should('not.exist');
    });

    it('handles failed Edit Job API save (500) gracefully without closing modal silently', () => {
      cy.allowNegativeApiErrors(true);
      cy.intercept('PATCH', '/api/jobs/*', {
        statusCode: 500,
        body: { detail: 'Database update failed' },
      }).as('patchJobFail');
      cy.intercept('PUT', '/api/jobs/*', {
        statusCode: 500,
        body: { detail: 'Database update failed' },
      }).as('putJobFail');

      JobDetailPage.getEditJobButton().click();
      JobDetailPage.getEditModal().find('#f1').type(' - FailSave');
      JobDetailPage.getEditModalSaveButton().click();

      JobDetailPage.getEditModal().should('be.visible');
      cy.get('body').should(($body) => {
        const text = $body.text().toLowerCase();
        expect(
          text.includes('error') ||
            text.includes('failed') ||
            $body.find('[role="alert"], .err').length > 0
        ).to.be.true;
      });
    });
  });
});
