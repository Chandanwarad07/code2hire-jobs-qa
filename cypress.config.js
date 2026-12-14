const { defineConfig } = require('cypress');
const fs = require('fs');
const path = require('path');

let e2eFindings = [];

module.exports = defineConfig({
  reporter: 'cypress-mochawesome-reporter',
  reporterOptions: {
    charts: true,
    reportPageTitle: 'Code2Hire E2E QA Automation Report',
    embeddedScreenshots: true,
    inlineAssets: true,
    saveAllAttempts: false,
    saveJson: true,
    reportDir: 'cypress/reports',
  },
  e2e: {
    baseUrl: 'https://beta.code2hire.ai',
    specPattern: 'cypress/e2e/tests/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    viewportWidth: 1920,
    viewportHeight: 1080,
    defaultCommandTimeout: 15000,
    pageLoadTimeout: 60000,
    requestTimeout: 30000,
    responseTimeout: 30000,
    video: true,
    videosFolder: 'cypress/videos',
    screenshotOnRunFailure: true,
    screenshotsFolder: 'cypress/screenshots',
    chromeWebSecurity: false,
    env: {
      adminEmail: 'super@code2hire.ai',
      adminPassword: process.env.CYPRESS_ADMIN_PASSWORD || 'Code2Hire@123',
      rahulEmail: 'rahul@acme.test',
      rahulPassword: process.env.CYPRESS_RAHUL_PASSWORD || 'Code2Hire@123',
    },
    setupNodeEvents(on, config) {
      require('cypress-mochawesome-reporter/plugin')(on);
      on('task', {
        logFinding(finding) {
          console.log('[QA_FINDING]', JSON.stringify(finding));
          return null;
        },
        resetE2EFindings() {
          e2eFindings = [];
          return null;
        },
        recordE2EFinding(finding) {
          e2eFindings.push({ ...finding, recordedAt: new Date().toISOString() });
          console.log('[E2E_FINDING]', JSON.stringify(finding));
          return null;
        },
        flushE2EFindings(filename = 'e2e_findings.json') {
          const outDir = path.join(__dirname, 'cypress', 'reports');
          fs.mkdirSync(outDir, { recursive: true });
          const outPath = path.join(outDir, filename);
          fs.writeFileSync(outPath, JSON.stringify(e2eFindings, null, 2), 'utf8');
          return outPath;
        },
      });
      return config;
    },
  },
});
