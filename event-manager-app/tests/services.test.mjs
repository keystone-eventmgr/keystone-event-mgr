import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  EVENT_SERVICE_CATEGORIES,
  ALL_EVENT_SERVICES,
  servicesCatalog,
} from '../src/lib/services.ts';
import { requestsApi } from '../src/lib/requests.ts';

describe('Event Management Services Catalog Verification Suite', () => {
  describe('8 Core Industry Categories', () => {
    const EXPECTED_CATEGORIES = [
      'Planning & Strategy',
      'Venue & Facilities',
      'Catering & Hospitality',
      'Technical & Audiovisual',
      'Entertainment & Content',
      'Registration & Operations',
      'Marketing & Sponsorship',
      'Post-Event',
    ];

    it('contains exactly the 8 specified industry categories', () => {
      assert.equal(EVENT_SERVICE_CATEGORIES.length, 8);
      const titles = EVENT_SERVICE_CATEGORIES.map(c => c.title);
      assert.deepEqual(titles, EXPECTED_CATEGORIES);
    });

    it('ensures each category has a valid key, icon, and non-empty service list', () => {
      for (const cat of EVENT_SERVICE_CATEGORIES) {
        assert.ok(cat.key, `Category ${cat.title} missing key`);
        assert.ok(cat.icon, `Category ${cat.title} missing icon`);
        assert.ok(Array.isArray(cat.services) && cat.services.length > 0, `Category ${cat.title} has no services`);
      }
    });
  });

  describe('34 Industry Services Completeness Check', () => {
    const EXPECTED_SERVICES_BY_CATEGORY = {
      'Planning & Strategy': [
        'Event Planning',
        'Budget & Cost Management',
        'Concept & Creative Direction',
        'Event Insurance',
        'Risk Management',
      ],
      'Venue & Facilities': [
        'Venue Management',
        'Space Design & Layout',
        'Decorations & Styling',
        'Signage & Branding',
        'Power & Electrical Services',
        'Waste Management',
      ],
      'Catering & Hospitality': [
        'Catering Services',
        'Bar & Beverage Services',
        'Guest Management',
        'Travel & Accommodation',
      ],
      'Technical & Audiovisual': [
        'Audiovisual (AV) Services',
        'Sound & Lighting',
        'Technical Direction',
        'Live Streaming Services',
        'Equipment Rental',
      ],
      'Entertainment & Content': [
        'Entertainment & Talent',
        'Photography & Videography',
        'Content Creation',
        'Social Media Management',
      ],
      'Registration & Operations': [
        'Registration & Check-in Services',
        'Ticketing Services',
        'Staffing & Human Resources',
        'Transportation & Logistics',
        'Security Services',
      ],
      'Marketing & Sponsorship': [
        'Event Marketing & Promotion',
        'Sponsorship Services',
        'Guest List Management',
      ],
      'Post-Event': [
        'Teardown & Demobilization',
        'Event Evaluation',
      ],
    };

    it('verifies total count of services is exactly 34 across all 8 categories', () => {
      assert.equal(ALL_EVENT_SERVICES.length, 34);
    });

    for (const [catTitle, expectedList] of Object.entries(EXPECTED_SERVICES_BY_CATEGORY)) {
      it(`verifies all ${expectedList.length} services in "${catTitle}"`, () => {
        const cat = EVENT_SERVICE_CATEGORIES.find(c => c.title === catTitle);
        assert.ok(cat, `Category ${catTitle} not found`);
        const actualNames = cat.services.map(s => s.name);
        assert.deepEqual(actualNames, expectedList);

        for (const s of cat.services) {
          assert.ok(s.id.startsWith('srv-'));
          assert.ok(s.description.length > 10, `Service ${s.name} missing detailed description`);
          assert.ok(s.defaultBudget > 0, `Service ${s.name} missing valid default budget`);
        }
      });
    }
  });

  describe('Services Catalog API & Helper Functions', () => {
    it('finds services by exact name case-insensitively', () => {
      const av = servicesCatalog.findServiceByName('audiovisual (av) services');
      assert.ok(av);
      assert.equal(av.name, 'Audiovisual (AV) Services');
      assert.equal(av.category, 'Technical & Audiovisual');
      assert.equal(av.defaultBudget, 650);

      const security = servicesCatalog.findServiceByName('Security Services');
      assert.ok(security);
      assert.equal(security.category, 'Registration & Operations');
    });

    it('filters services by category key', () => {
      const cateringServices = servicesCatalog.getServicesByCategory('catering');
      assert.equal(cateringServices.length, 4);
      assert.ok(cateringServices.some(s => s.name === 'Catering Services'));
      assert.ok(cateringServices.some(s => s.name === 'Bar & Beverage Services'));
    });

    it('searches services across keywords and descriptions', () => {
      const results = servicesCatalog.searchServices('streaming');
      assert.ok(results.length >= 1);
      assert.ok(results.some(s => s.name === 'Live Streaming Services'));

      const budgetResults = servicesCatalog.searchServices('financial planning');
      assert.ok(budgetResults.some(s => s.name === 'Budget & Cost Management'));
    });
  });

  describe('Integration with Service Requests & Work Orders API', () => {
    it('creates and dispatches work orders for services across different categories', async () => {
      const categoriesToTest = [
        { category: 'Planning & Strategy', service: 'Event Planning', budget: 500 },
        { category: 'Catering & Hospitality', service: 'Catering Services', budget: 800 },
        { category: 'Technical & Audiovisual', service: 'Live Streaming Services', budget: 450 },
        { category: 'Post-Event', service: 'Teardown & Demobilization', budget: 350 },
      ];

      for (const item of categoriesToTest) {
        const wo = await requestsApi.createWorkOrder({
          providerId: 'Broadcast to All Network Providers',
          requesterId: 'Alex Partner',
          serviceName: item.service,
          category: item.category,
          date: new Date('2026-11-20'),
          startTime: '10:00',
          endTime: '14:00',
          estimatedAmount: item.budget,
          message: `Testing work order dispatch for ${item.service}`,
        });

        assert.ok(wo.id.startsWith('wo_'));
        assert.equal(wo.serviceName, item.service);
        assert.equal(wo.category, item.category);
        assert.equal(wo.estimatedAmount, item.budget);
        assert.equal(wo.status, 'open');
      }
    });
  });
});
