import RecruiterDashboardPage from '../pages/RecruiterDashboardPage';
import JobWizardPage from '../pages/JobWizardPage';
import AddCandidateModal from '../pages/AddCandidateModal';
import TalentPoolPage from '../pages/TalentPoolPage';
import JobDetailPage from '../pages/JobDetailPage';

describe(
  'Recruiter E2E Workflow: Job Creation, Candidate Onboarding, Talent Pool & Round Invite',
  { testIsolation: false },
  () => {
    const runTag = String(Date.now()).slice(-6);
    const runLetters = runTag
      .split('')
      .map((d) => String.fromCharCode(97 + Number(d)))
      .join('');
    const candName = `Aarav QA ${runLetters}`;
    const candEmail = `aarav.qa.${runTag}@acme.test`;
    const candPhone = `9876${runTag}`;

    let createdJobId = null;
    let postJobsCallCount = 0;

    const scrollActiveView = (y) => {
      cy.window().then((win) => {
        const scroller =
          Array.from(win.document.querySelectorAll('main, div')).find(
            (el) => el.scrollHeight > el.clientHeight + 20 && getComputedStyle(el).overflowY !== 'visible'
          ) || win.document.scrollingElement;
        if (scroller) scroller.scrollTop = y;
        win.scrollTo(0, y);
      });
    };

    before(() => {
      cy.clearCookies();
      cy.clearLocalStorage();
      cy.clearAllSessionStorage();
      cy.task('resetE2EFindings');
    });

    beforeEach(() => {
      cy.viewport(1920, 1080);
    });

    context('Module A: Authentication & Navigation', () => {
      it('TC-E2E-01: logs in as rahul@acme.test, verifies dashboard greeting, and opens New job with Hira', () => {
        cy.loginAsRecruiter();
        RecruiterDashboardPage.getGreetingHeading()
          .should('be.visible')
          .and('contain.text', 'Rahul')
          .invoke('text')
          .then((greeting) => {
            cy.task('recordE2EFinding', {
              type: 'INFO_DASHBOARD_GREETING',
              step: 'Module A',
              greeting: greeting.trim(),
            });
          });

        RecruiterDashboardPage.getNewJobWithHiraButton().should('be.visible').click();
        cy.url().should('include', '/app/jobs/new');
      });
    });

    context('Module B: Job Creation Wizard (Steps 1 to 5)', () => {
      it('TC-E2E-02: Step 1 - Describe ("QA testing") & Draft with Hira AI generation', () => {
        cy.intercept('POST', '/api/jobs/draft').as('draftWithHira');
        JobWizardPage.getJdTextarea().should('be.visible').clear().type('QA testing');
        JobWizardPage.getDraftWithHiraButton().should('not.be.disabled').click();
        cy.wait('@draftWithHira', { timeout: 30000 }).then((interception) => {
          expect(interception.response.statusCode).to.eq(200);
        });
        JobWizardPage.getJobTitleInput().should('be.visible');
      });

      it('TC-E2E-03: Step 2 - Verifies AI title/level, sets Level 2 & Must-have skills, audits Ask Hira & header clipping', () => {
        JobWizardPage.getJobTitleInput().should('have.value', 'QA Test Engineer');
        JobWizardPage.getLevelSelect().find('option:selected').should('contain.text', 'Mid');

        // Audit Ask Hira overlap before scrolling
        cy.auditUiGeometry('label.check.small', 'Must-have checkbox', 'Module B - Step 2 (top)');
        cy.auditUiGeometry('button:contains("Next")', 'Next button', 'Module B - Step 2 (top)');

        JobWizardPage.getSkillRows().should('have.length.at.least', 5);
        JobWizardPage.getSkillRows().each(($row) => {
          cy.wrap($row).find('select.select').select('2');
          cy.wrap($row).find('label.check.small input[type="checkbox"]').check({ force: true });
        });

        // Scroll down and check sticky header clipping on skill rows
        scrollActiveView(300);
        cy.auditUiGeometry('div.row:has(button[aria-label="Remove skill"])', 'Skill row', 'Module B - Step 2 (scrolled)');

        JobWizardPage.getNextButton().click({ scrollBehavior: 'center' });
        JobWizardPage.getRoundCards().should('have.length.at.least', 3);
      });

      it('TC-E2E-04: Step 3 - Switches Round 3 to AI interview · Hira, checks dropdown sync & UI overlap', () => {
        JobWizardPage.getRoundTypeSelect(3).should('have.value', 'live');
        JobWizardPage.getRoundSubOptions(3).should('exist');

        let initialRound3Name = '';
        JobWizardPage.getRoundNameInput(3)
          .invoke('val')
          .then((val) => {
            initialRound3Name = val;
          });

        JobWizardPage.getRoundTypeSelect(3).select('ai_interview');
        JobWizardPage.getRoundTypeSelect(3).should('have.value', 'ai_interview');
        JobWizardPage.getRoundSubOptions(3).should('not.exist');

        // Check if Round 3 name retained stale "Live Technical Interview" label
        JobWizardPage.getRoundNameInput(3)
          .invoke('val')
          .then((updatedName) => {
            if (updatedName === initialRound3Name && /live/i.test(updatedName)) {
              cy.task('recordE2EFinding', {
                type: 'DROPDOWN_STALE_ROUND_NAME',
                step: 'Module B - Step 3',
                detail: `Switching Round 3 from "Live interview" to "AI interview · Hira" left round name unchanged as "${updatedName}"`,
              });
            }
          });

        cy.auditUiGeometry('button:contains("Next")', 'Next button', 'Module B - Step 3');
        cy.auditUiGeometry('div.round-ed', 'Round card', 'Module B - Step 3');

        JobWizardPage.getNextButton().click({ scrollBehavior: 'center' });
        JobWizardPage.getLocationInput().should('be.visible');
      });

      it('TC-E2E-05: Step 4 - Fills Details (Bengaluru, Hybrid, Engineering, Private, Salary, Hires, Deadline)', () => {
        JobWizardPage.getLocationInput().clear().type('Bengaluru');
        JobWizardPage.getWorkModeSelect().select('hybrid');
        JobWizardPage.getTeamSelect().select('Engineering');
        JobWizardPage.getTeamSelect().find('option:selected').should('contain.text', 'Engineering');
        JobWizardPage.getVisibilitySelect().select('private');
        JobWizardPage.getSalaryFromInput().clear().type('1200000');
        JobWizardPage.getSalaryToInput().clear().type('1800000');
        JobWizardPage.getHiresNeededInput().clear().type('1');
        JobWizardPage.getDeadlineInput().clear().type('2026-12-31');

        cy.auditUiGeometry('label:contains("Client name")', 'Client name field', 'Module B - Step 4 (top)');
        scrollActiveView(250);
        cy.auditUiGeometry('label:contains("Location")', 'Location field', 'Module B - Step 4 (scrolled)');

        JobWizardPage.getNextButton().click({ scrollBehavior: 'center' });
        JobWizardPage.getCreateAndPublishButton().should('be.visible');
      });

      it('TC-E2E-06: Step 5 - Verifies summary, publishes Live job, and checks duplicate/state persistence', () => {
        cy.get('body').should('contain.text', 'QA Test Engineer');
        cy.get('body').should('contain.text', 'Bengaluru');
        cy.auditUiGeometry('button:contains("Create and publish")', 'Create and publish button', 'Module B - Step 5');

        cy.intercept('POST', '/api/jobs', (req) => {
          postJobsCallCount += 1;
          req.continue();
        }).as('createAndPublishJob');
        cy.intercept('POST', '/api/jobs/*/publish').as('publishJob');

        JobWizardPage.getCreateAndPublishButton().click({ scrollBehavior: 'center' });
        cy.wait('@createAndPublishJob').then((interception) => {
          expect(interception.response.statusCode).to.be.oneOf([200, 201]);
          const body = interception.response.body || {};
          createdJobId = body.id || body.job_id || (body.job && body.job.id) || null;
          expect(postJobsCallCount, 'Should not send duplicate POST /api/jobs requests').to.eq(1);
        });
        cy.wait('@publishJob').then((pubInterception) => {
          expect(pubInterception.response.statusCode).to.be.oneOf([200, 201]);
          if (!createdJobId) {
            const m = pubInterception.request.url.match(/\/api\/jobs\/(\d+)\/publish/);
            if (m) createdJobId = Number(m[1]);
          }
          expect(createdJobId, 'Created job ID returned by API').to.exist;
        });

        cy.url().should('match', /\/app\/jobs(\/\d+)?/);
        cy.get('span.chip.good').should('contain.text', 'Live');

        // Verify wizard state cleared when revisiting /app/jobs/new
        cy.visit('/app/jobs/new');
        JobWizardPage.getJdTextarea().should('have.value', '');
      });
    });

    context('Module C: Add Candidate & Talent Pool Assignment', () => {
      it('TC-E2E-07: opens + Add candidate from header, submits new candidate with details & skills', () => {
        cy.visit(`/app/jobs/${createdJobId}`);
        cy.url().should('include', `/app/jobs/${createdJobId}`);

        RecruiterDashboardPage.getHeaderAddCandidateButton().should('be.visible').click();
        AddCandidateModal.getModal().should('be.visible');

        AddCandidateModal.getFullNameInput().clear().type(candName);
        AddCandidateModal.getEmailInput().clear().type(candEmail);
        AddCandidateModal.getPhoneInput().clear().type(candPhone);
        AddCandidateModal.getCityInput().clear().type('Bengaluru');

        AddCandidateModal.expandMoreDetailsSafely();
        AddCandidateModal.getHeadlineInput().clear().type('QA Test Engineer');
        AddCandidateModal.getExperienceInput().clear().type('4');
        AddCandidateModal.getSkillsInput().type('Cypress{enter}API Testing{enter}SQL{enter}');
        AddCandidateModal.getResumeTextarea()
          .clear()
          .type('Senior QA Test Engineer skilled in manual testing, Cypress automation, API testing, and SQL.');

        cy.intercept('POST', '**/api/**').as('createCandidate');
        AddCandidateModal.getSubmitButton().should('not.be.disabled').click();
        cy.wait('@createCandidate').then((interception) => {
          expect(interception.response.statusCode).to.be.oneOf([200, 201]);
        });
        AddCandidateModal.getModal().should('contain.text', 'added');
        AddCandidateModal.getCloseButton().click();
        AddCandidateModal.getModal().should('not.exist');
      });

      it('TC-E2E-08: navigates to Talent pool without reload, verifies candidate appears, and links to QA Test Engineer', () => {
        cy.intercept('GET', '/api/talent-pool*').as('talentList');
        RecruiterDashboardPage.getSidebarLink('Talent pool').click();
        cy.url().should('include', '/app/talent');
        cy.wait('@talentList').its('response.statusCode').should('eq', 200);

        cy.intercept('GET', '/api/talent-pool*').as('talentSearch');
        TalentPoolPage.getSearchInput().clear().type(candName);
        cy.wait('@talentSearch').its('response.statusCode').should('eq', 200);

        TalentPoolPage.getTableRows().should('contain.text', candName);
        cy.auditUiGeometry('table.tbl tbody tr button', 'Talent pool row action', 'Module C - Talent Pool');

        TalentPoolPage.getRowCheckboxByName(candName).check({ force: true });
        TalentPoolPage.getAddToJobButton().should('be.visible').click();

        TalentPoolPage.getAssignModal().should('be.visible');
        TalentPoolPage.getLiveJobSelect()
          .find('option')
          .should('have.length.greaterThan', 1);
        TalentPoolPage.getLiveJobSelect().then(($sel) => {
          const byId = $sel.find(`option[value="${createdJobId}"]`);
          if (byId.length > 0) {
            cy.wrap($sel).select(String(createdJobId));
          } else {
            const matching = $sel
              .find('option')
              .filter((_, o) => (o.textContent || '').includes('QA Test Engineer'))
              .first();
            cy.wrap($sel).select(matching.val());
          }
        });

        cy.intercept('POST', '**/api/**').as('assignToJob');
        TalentPoolPage.getAssignConfirmButton().should('not.be.disabled').click();
        cy.wait('@assignToJob').its('response.statusCode').should('be.oneOf', [200, 201]);
        TalentPoolPage.getAssignModal().should('not.exist');
      });
    });

    context('Module D: Candidate Pipeline & Round Invitation', () => {
      it('TC-E2E-09: opens QA Test Engineer job, selects candidate, invites to round with Interviewer & Date/Time', () => {
        cy.intercept('GET', '/api/jobs*').as('jobsList');
        RecruiterDashboardPage.getSidebarLink('Jobs').click();
        cy.url().should('include', '/app/jobs');
        cy.wait('@jobsList');
        cy.get('table.tbl').should('contain.text', 'QA Test Engineer');

        cy.visit(`/app/jobs/${createdJobId}`);
        cy.url().should('include', `/app/jobs/${createdJobId}`);
        cy.get('span.chip.good').should('contain.text', 'Live');

        JobDetailPage.getCandidateRowByName(candName).should('be.visible');
        JobDetailPage.getCandidateCheckboxByName(candName).check({ force: true });
        JobDetailPage.getInviteToNextRoundButton().should('be.visible').click();

        JobDetailPage.getInviteModal().should('be.visible');

        // Select Round 4 (Live interview, index "3") so Interviewer dropdown populates & can be selected
        JobDetailPage.getInviteRoundSelect().select('3');
        JobDetailPage.getInviteInterviewerSelect().find('option').should('have.length.greaterThan', 1);
        JobDetailPage.getInviteInterviewerSelect()
          .find('option')
          .eq(1)
          .invoke('val')
          .then((interviewerVal) => {
            JobDetailPage.getInviteInterviewerSelect().select(interviewerVal);
          });

        JobDetailPage.getInviteWhenInput().clear().type('2026-12-20T14:00');

        cy.intercept('POST', '**/api/**').as('sendInvite');
        JobDetailPage.getSendInvitesButton().should('not.be.disabled').click();
        cy.wait('@sendInvite').its('response.statusCode').should('be.oneOf', [200, 201]);

        JobDetailPage.getInviteModal().should('not.exist');
        cy.get('body').should(($body) => {
          const txt = $body.text().toLowerCase();
          expect(
            txt.includes('invited') || txt.includes('sent') || txt.includes('in a round') || $body.find('.toast').length > 0
          ).to.be.true;
        });
      });

      it('TC-E2E-10: audits captured UI overlap, header clipping, and round dropdown sync findings', () => {
        cy.task('flushE2EFindings', 'e2e_findings.json').then((savedPath) => {
          cy.readFile(savedPath).then((findings) => {
            const uiDefects = findings.filter((f) =>
              ['UI_OVERLAP_ASK_HIRA', 'HEADER_CLIPPING', 'DROPDOWN_STALE_ROUND_NAME'].includes(f.type)
            );
            expect(
              uiDefects,
              `Detected ${uiDefects.length} UI/UX defect(s): ${JSON.stringify(uiDefects)}`
            ).to.have.length(0);
          });
        });
      });
    });
  }
);
