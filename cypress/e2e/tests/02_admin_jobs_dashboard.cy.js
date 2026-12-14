import AdminJobsPage from '../pages/AdminJobsPage';

describe('Module 2: Jobs Dashboard & Listing (/admin/jobs)', () => {
  beforeEach(() => {
    cy.loginWithSession();
    AdminJobsPage.visit();
    AdminJobsPage.getTable().find('tbody tr td b', { timeout: 15000 }).should('exist');
  });

  context('Table, Shell & Read-Only Rendering', () => {
    it('renders desktop sidebar navigation, version badge, and footer', () => {
      cy.viewport(1440, 900);
      AdminJobsPage.getSidebar().should('be.visible');
      AdminJobsPage.getSidebarLinks().should('have.length.at.least', 14);
      AdminJobsPage.getVersionBadge().should('be.visible').and('contain.text', 'V');
      AdminJobsPage.getFooter().should('be.visible').and('contain.text', 'Code2Hire');
    });

    it('renders all 6 expected table columns and populated rows with valid status chips', () => {
      const expectedHeaders = ['Job', 'Company', 'Status', 'Candidates', 'Location', 'Created'];
      AdminJobsPage.getTableHeaders().should('have.length', 6);
      expectedHeaders.forEach((headerText, idx) => {
        AdminJobsPage.getTableHeaders().eq(idx).should('contain.text', headerText);
      });

      AdminJobsPage.getTableRows().should('have.length.greaterThan', 0);
      AdminJobsPage.getTableRows().first().within(() => {
        cy.get('td').should('have.length', 6);
        cy.get('span.chip')
          .invoke('text')
          .then((txt) => {
            expect(['Live', 'Draft', 'Awaiting approval', 'Closed']).to.include(txt.trim());
          });
      });
    });

    it('keeps /admin/jobs read-only when clicking a job row', () => {
      AdminJobsPage.getTableRows().first().click();
      cy.url().should('include', '/admin/jobs');
      cy.get('div.modal[role="dialog"]').should('not.exist');
    });
  });

  context('Responsive Layout & Navigation Probe', () => {
    it('checks for horizontal overflow on desktop and tablet viewports', () => {
      [
        [1440, 900],
        [768, 1024],
      ].forEach(([w, h]) => {
        cy.viewport(w, h);
        cy.window().then((win) => {
          const docEl = win.document.documentElement;
          expect(
            docEl.scrollWidth,
            `Horizontal overflow detected at ${w}x${h}`
          ).to.be.lte(docEl.clientWidth + 2);
        });
      });
    });

    it('checks mobile navigation availability when sidebar collapses at 620px width', () => {
      cy.viewport(620, 900);
      AdminJobsPage.getSidebar().then(($aside) => {
        if (!$aside.is(':visible')) {
          // If sidebar hides on narrow viewports, header must provide a menu toggle
          cy.get('header.top').then(($header) => {
            const hasHamburger =
              $header.find('button').filter((_, el) => {
                const label = (el.getAttribute('aria-label') || '').toLowerCase();
                const cls = (el.className || '').toLowerCase();
                return (
                  label.includes('menu') ||
                  label.includes('nav') ||
                  cls.includes('hamburger') ||
                  cls.includes('menu-btn')
                );
              }).length > 0;
            expect(
              hasHamburger,
              'BUG: Sidebar hides at 620px width without any hamburger/mobile navigation toggle in header'
            ).to.be.true;
          });
        }
      });
    });
  });

  context('Column Sorting', () => {
    it('defaults to Created descending sort', () => {
      cy.contains('table.tbl thead th.sortable', 'Created').should(
        'have.attr',
        'aria-sort',
        'descending'
      );
    });

    it('sorts by Job title ascending then descending with matching API params', () => {
      AdminJobsPage.sortByColumn('Job').then((interception) => {
        expect(interception.request.url).to.include('sort=title');
        expect(interception.request.url).to.include('dir=asc');
        expect(interception.response.statusCode).to.eq(200);
      });

      AdminJobsPage.sortByColumn('Job').then((interception) => {
        expect(interception.request.url).to.include('sort=title');
        expect(interception.request.url).to.include('dir=desc');
        expect(interception.response.statusCode).to.eq(200);
      });
    });

    it('sorts by Status and Created columns cleanly', () => {
      AdminJobsPage.sortByColumn('Status').then((interception) => {
        expect(interception.request.url).to.include('sort=status');
        expect(interception.response.statusCode).to.eq(200);
      });

      AdminJobsPage.sortByColumn('Created').then((interception) => {
        expect(interception.request.url).to.include('sort=created');
        expect(interception.response.statusCode).to.eq(200);
      });
    });
  });

  context('Pagination, Density & Column Controls', () => {
    it('changes rows per page (10, 50) and updates rendered row count', () => {
      AdminJobsPage.changeRowsPerPage(10).then((interception) => {
        expect(interception.request.url).to.include('size=10');
        expect(interception.response.statusCode).to.eq(200);
      });
      AdminJobsPage.getTableRows().should('have.length.at.most', 10);

      AdminJobsPage.changeRowsPerPage(50).then((interception) => {
        expect(interception.request.url).to.include('size=50');
        expect(interception.response.statusCode).to.eq(200);
      });
      AdminJobsPage.getTableRows().should('have.length.at.most', 50);
    });

    it('navigates between page 1 and page 2 using pager controls', () => {
      AdminJobsPage.getPrevPageButton().should('be.disabled');
      AdminJobsPage.clickNextPage().then((interception) => {
        expect(interception.request.url).to.include('page=2');
        expect(interception.response.statusCode).to.eq(200);
        const body = interception.response.body || {};
        cy.log(`Page 2 response page=${body.page}, total=${body.total}, count=${(body.items || body.jobs || []).length}`);
      });
      AdminJobsPage.getPager().find('button.on').should('contain.text', '2');
      AdminJobsPage.getPrevPageButton().should('not.be.disabled');

      AdminJobsPage.clickPrevPage().then((interception) => {
        expect(interception.request.url).to.include('page=1');
        expect(interception.response.statusCode).to.eq(200);
      });
      AdminJobsPage.getPager().find('button.on').should('contain.text', '1');
    });

    it('toggles row density between Compact and Comfortable', () => {
      AdminJobsPage.getDensityToggleButton().should('contain.text', 'Compact').click();
      AdminJobsPage.getDensityToggleButton().should('contain.text', 'Comfortable');
      AdminJobsPage.getTable().should('have.attr', 'style').and('include', '13px');
      AdminJobsPage.getDensityToggleButton().click();
      AdminJobsPage.getDensityToggleButton().should('contain.text', 'Compact');
    });

    it('hides and restores table columns via Columns popover', () => {
      AdminJobsPage.getColumnsButton().click();
      cy.contains('label.check', 'Location').find('input[type="checkbox"]').uncheck();
      AdminJobsPage.getTableHeaders().should('have.length', 5);
      AdminJobsPage.getTableHeaders().should('not.contain.text', 'Location');

      cy.contains('label.check', 'Location').find('input[type="checkbox"]').check();
      AdminJobsPage.getTableHeaders().should('have.length', 6);
      AdminJobsPage.getTableHeaders().should('contain.text', 'Location');
    });
  });

  context('Broken Links & Images Audit', () => {
    it('verifies all visible images load properly and sidebar links are valid', () => {
      cy.get('body').then(($body) => {
        const imgs = $body.find('img');
        if (imgs.length > 0) {
          cy.get('img').each(($img) => {
            cy.wrap($img)
              .should('be.visible')
              .and(($el) => {
                expect($el[0].naturalWidth, `Broken image: ${$el.attr('src')}`).to.be.greaterThan(0);
              });
          });
        }
      });

      AdminJobsPage.getSidebarLinks().each(($link) => {
        const href = $link.attr('href');
        expect(href, 'Sidebar link missing href').to.be.a('string').and.not.be.empty;
        if (href && href.startsWith('/')) {
          cy.request({ url: href, failOnStatusCode: false }).its('status').should('be.lt', 400);
        }
      });
    });
  });
});
