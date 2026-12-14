class JobWizardPage {
  visitNewJob() {
    cy.visit('/app/jobs/new');
    return this;
  }

  getStepperSteps() {
    return cy.get('div.stepper button.st');
  }

  getBackButton() {
    return cy.contains('button', 'Back');
  }

  // Step 1: Describe
  getJdTextarea() {
    return cy.get('textarea.textarea');
  }

  getDraftWithHiraButton() {
    return cy.contains('button', 'Draft with Hira');
  }

  getStartFromScratchButton() {
    return cy.contains('button', 'Start from scratch');
  }

  getTemplateSelect() {
    return cy.get('select.select');
  }

  // Step 2: Skills (resilient label-based locators + legacy ID getters for existing specs)
  getJobTitleInput() {
    return cy.contains('label', 'Job title').parent().find('input.input');
  }

  getLevelSelect() {
    return cy.contains('label', 'Level').parent().find('select.select');
  }

  getDescriptionTextarea() {
    return cy.contains('label', 'Description').parent().find('textarea.textarea');
  }

  getSkillRows() {
    return cy.get('button[aria-label="Remove skill"]').closest('div.row');
  }

  getAddSkillInput() {
    return cy.get('input[placeholder="Add a skill"]');
  }

  getAddSkillSubmitButton() {
    return cy.get('input[placeholder="Add a skill"]').closest('form').find('button[type="submit"]');
  }

  getRemoveSkillButtons() {
    return cy.get('button[aria-label="Remove skill"]');
  }

  getNextButton() {
    return cy.contains('button', 'Next');
  }

  // Step 3: Rounds
  getAddRoundButton() {
    return cy.contains('button', 'Add round');
  }

  getRoundCards() {
    return cy.get('div.round-ed');
  }

  getRoundTypeSelect(roundNumber) {
    return cy.get(`select[aria-label="Round ${roundNumber} type"]`);
  }

  getRoundNameInput(roundNumber) {
    return cy.get(`input[aria-label="Round ${roundNumber} name"]`);
  }

  getRoundSubOptions(roundNumber) {
    return cy.get(`div.isha-help[aria-label^="Round ${roundNumber}:"]`);
  }

  getFieldErrors() {
    return cy.get('span.field-err');
  }

  // Step 4: Details (label-based resilient locators)
  getLocationInput() {
    return cy.contains('label', 'Location').parent().find('input.input');
  }

  getWorkModeSelect() {
    return cy.contains('label', 'Work mode').parent().find('select.select');
  }

  getTeamSelect() {
    return cy.contains('label', 'Team').parent().find('select.select');
  }

  getVisibilitySelect() {
    return cy.contains('label', 'Visibility').parent().find('select.select');
  }

  getSalaryFromInput() {
    return cy.contains('label', 'Salary from').parent().find('input[type="number"]');
  }

  getSalaryToInput() {
    return cy.contains('label', 'Salary to').parent().find('input[type="number"]');
  }

  getHiresNeededInput() {
    return cy.contains('label', 'Hires needed').parent().find('input[type="number"]');
  }

  getDeadlineInput() {
    return cy.contains('label', 'Deadline').parent().find('input[type="date"]');
  }

  getClientNameInput() {
    return cy.contains('label', 'Client name').parent().find('input.input');
  }

  // Step 5: Review
  getSaveAsDraftButton() {
    return cy.contains('button', 'Save as draft');
  }

  getCreateAndPublishButton() {
    return cy.contains('button', 'Create and publish');
  }
}

export default new JobWizardPage();
