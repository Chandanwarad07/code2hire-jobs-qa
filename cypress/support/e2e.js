import 'cypress-mochawesome-reporter/register';
import addContext from 'mochawesome/addContext';
import { qaMonitorState } from './errorMonitor';
import './commands';

let capturedConsoleErrors = [];
let capturedUncaughtErrors = [];
let capturedNetworkErrors = [];

// Capture console.error & runtime errors before app scripts execute
Cypress.on('window:before:load', (win) => {
  const origConsoleError = win.console.error.bind(win.console);
  win.console.error = (...args) => {
    const msg = args
      .map((a) => {
        if (a instanceof Error) return `${a.name}: ${a.message}`;
        if (typeof a === 'object') {
          try {
            return JSON.stringify(a);
          } catch {
            return String(a);
          }
        }
        return String(a);
      })
      .join(' ');
    capturedConsoleErrors.push({
      url: win.location.href,
      message: msg,
      timestamp: new Date().toISOString(),
    });
    origConsoleError(...args);
  };

  win.addEventListener('unhandledrejection', (event) => {
    capturedUncaughtErrors.push({
      type: 'unhandledrejection',
      message: event.reason ? String(event.reason) : 'Unknown promise rejection',
      url: win.location.href,
      timestamp: new Date().toISOString(),
    });
  });
});

Cypress.on('uncaught:exception', (err) => {
  capturedUncaughtErrors.push({
    type: 'uncaught:exception',
    message: `${err.name}: ${err.message}`,
    timestamp: new Date().toISOString(),
  });
  // Return false so test continues and reports all findings in afterEach
  return false;
});

beforeEach(() => {
  capturedConsoleErrors = [];
  capturedUncaughtErrors = [];
  capturedNetworkErrors = [];
  qaMonitorState.allowApiErrors = false;
  qaMonitorState.allowConsoleErrors = false;

  // Global network monitor for 4xx/5xx API responses
  cy.intercept({ url: '**/api/**', middleware: true }, (req) => {
    req.on('after:response', (res) => {
      if (res.statusCode >= 400) {
        capturedNetworkErrors.push({
          method: req.method,
          url: req.url,
          statusCode: res.statusCode,
          body:
            typeof res.body === 'object'
              ? JSON.stringify(res.body).slice(0, 300)
              : String(res.body || '').slice(0, 300),
          timestamp: new Date().toISOString(),
        });
      }
    });
  });
});

afterEach(function () {
  const testObj = this.currentTest;
  const allowApi = qaMonitorState.allowApiErrors;
  const allowConsole = qaMonitorState.allowConsoleErrors;

  if (capturedConsoleErrors.length > 0) {
    addContext({ test: testObj }, { title: 'Captured console.error', value: capturedConsoleErrors });
  }
  if (capturedUncaughtErrors.length > 0) {
    addContext({ test: testObj }, { title: 'Captured uncaught exceptions', value: capturedUncaughtErrors });
  }
  if (capturedNetworkErrors.length > 0) {
    addContext({ test: testObj }, { title: 'Captured HTTP 4xx/5xx responses', value: capturedNetworkErrors });
  }

  if (!allowConsole && capturedConsoleErrors.length > 0) {
    throw new Error(
      `Unexpected console.error detected during "${testObj.title}": ${JSON.stringify(capturedConsoleErrors)}`
    );
  }
  if (!allowConsole && capturedUncaughtErrors.length > 0) {
    throw new Error(
      `Uncaught exception detected during "${testObj.title}": ${JSON.stringify(capturedUncaughtErrors)}`
    );
  }
  if (!allowApi && capturedNetworkErrors.length > 0) {
    throw new Error(
      `Unexpected HTTP 4xx/5xx API error detected during "${testObj.title}": ${JSON.stringify(capturedNetworkErrors)}`
    );
  }
});
