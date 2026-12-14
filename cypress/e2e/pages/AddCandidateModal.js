class AddCandidateModal {
  getModal() {
    return cy.get('div.modal[role="dialog"]');
  }

  getFullNameInput() {
    return this.getModal().find('input[name="c2h-cand-name"]');
  }

  getEmailInput() {
    return this.getModal().find('input[name="c2h-cand-email"]');
  }

  getCountryCodeSelect() {
    return this.getModal().find('select[aria-label="Country code"]');
  }

  getPhoneInput() {
    return this.getModal().find('input[name="c2h-cand-phone"]');
  }

  getCityInput() {
    return this.getModal().find('input[name="c2h-cand-city"]');
  }

  getMoreDetailsToggle() {
    return this.getModal().find('button.more-toggle');
  }

  getHeadlineInput() {
    return this.getModal().contains('label', 'Headline').parent().find('input.input');
  }

  getExperienceInput() {
    return this.getModal().contains('label', 'experience').parent().find('input[type="number"]');
  }

  getSkillsInput() {
    return this.getModal().find('div.chips-box input');
  }

  getResumeTextarea() {
    return this.getModal().find('textarea[data-allow-paste="1"], textarea.textarea');
  }

  getSubmitButton() {
    return this.getModal().find('div.modal-f').contains('button.btn.primary', 'Add candidate');
  }

  getCancelButton() {
    return this.getModal().find('div.modal-f').contains('button', 'Cancel');
  }

  getCloseButton() {
    return this.getModal().find('div.modal-f').contains('button', 'Close');
  }

  expandMoreDetailsSafely() {
    this.getMoreDetailsToggle().then(($btn) => {
      if ($btn.attr('aria-expanded') !== 'true') {
        cy.wrap($btn).click();
      }
    });
    // Retry once if on-blur validation on an earlier field shifted layout on first click
    this.getMoreDetailsToggle().then(($btn) => {
      if ($btn.attr('aria-expanded') !== 'true') {
        cy.wrap($btn).click();
      }
    });
    this.getMoreDetailsToggle().should('have.attr', 'aria-expanded', 'true');
  }
}

export default new AddCandidateModal();
