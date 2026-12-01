/**
 * Comprehensive Event Management Services Catalog
 * Grouped into 8 primary industry categories with descriptions and budget guidelines
 */
import type { EventServiceCategory, EventServiceItem, ServiceCategoryKey } from '@/types';

export const EVENT_SERVICE_CATEGORIES: EventServiceCategory[] = [
  {
    key: 'planning',
    title: 'Planning & Strategy',
    icon: '🎯',
    services: [
      {
        id: 'srv-plan-01',
        name: 'Event Planning',
        category: 'Planning & Strategy',
        categoryKey: 'planning',
        description: 'Scheduling, vendor coordination, timeline management, and milestone tracking.',
        defaultBudget: 500,
      },
      {
        id: 'srv-plan-02',
        name: 'Budget & Cost Management',
        category: 'Planning & Strategy',
        categoryKey: 'planning',
        description: 'Financial planning, expense forecasting, invoice auditing, and cost control.',
        defaultBudget: 350,
      },
      {
        id: 'srv-plan-03',
        name: 'Concept & Creative Direction',
        category: 'Planning & Strategy',
        categoryKey: 'planning',
        description: 'Theme formulation, visual identity, brand cohesion, and creative motifs.',
        defaultBudget: 450,
      },
      {
        id: 'srv-plan-04',
        name: 'Event Insurance',
        category: 'Planning & Strategy',
        categoryKey: 'planning',
        description: 'Comprehensive general liability, property coverage, and cancellation protection.',
        defaultBudget: 300,
      },
      {
        id: 'srv-plan-05',
        name: 'Risk Management',
        category: 'Planning & Strategy',
        categoryKey: 'planning',
        description: 'Safety planning, incident protocols, emergency evacuation, and compliance.',
        defaultBudget: 400,
      },
    ],
  },
  {
    key: 'venue',
    title: 'Venue & Facilities',
    icon: '🏛️',
    services: [
      {
        id: 'srv-venue-01',
        name: 'Venue Management',
        category: 'Venue & Facilities',
        categoryKey: 'venue',
        description: 'Securing, contracting, liaisoning, and overseeing the physical location.',
        defaultBudget: 600,
      },
      {
        id: 'srv-venue-02',
        name: 'Space Design & Layout',
        category: 'Venue & Facilities',
        categoryKey: 'venue',
        description: '2D/3D floor plans, seating arrangements, crowd flow, and stage placement.',
        defaultBudget: 350,
      },
      {
        id: 'srv-venue-03',
        name: 'Decorations & Styling',
        category: 'Venue & Facilities',
        categoryKey: 'venue',
        description: 'Visual styling, floral arrangements, drapery, centerpiece setup, and ambiance.',
        defaultBudget: 500,
      },
      {
        id: 'srv-venue-04',
        name: 'Signage & Branding',
        category: 'Venue & Facilities',
        categoryKey: 'venue',
        description: 'Wayfinding, vinyl wraps, entrance banners, and sponsor branding displays.',
        defaultBudget: 250,
      },
      {
        id: 'srv-venue-05',
        name: 'Power & Electrical Services',
        category: 'Venue & Facilities',
        categoryKey: 'venue',
        description: 'Heavy duty wiring, backup generators, voltage balancing, and load management.',
        defaultBudget: 450,
      },
      {
        id: 'srv-venue-06',
        name: 'Waste Management',
        category: 'Venue & Facilities',
        categoryKey: 'venue',
        description: 'Post-event cleanup, sorting, green waste recycling, and venue reclamation.',
        defaultBudget: 200,
      },
    ],
  },
  {
    key: 'catering',
    title: 'Catering & Hospitality',
    icon: '🍽️',
    services: [
      {
        id: 'srv-cat-01',
        name: 'Catering Services',
        category: 'Catering & Hospitality',
        categoryKey: 'catering',
        description: 'Culinary preparation, plated dinners, buffet stations, hors d’oeuvres, and dietary options.',
        defaultBudget: 800,
      },
      {
        id: 'srv-cat-02',
        name: 'Bar & Beverage Services',
        category: 'Catering & Hospitality',
        categoryKey: 'catering',
        description: 'Licensed mixologists, cocktail bars, wine service, and premium non-alcoholic refreshments.',
        defaultBudget: 400,
      },
      {
        id: 'srv-cat-03',
        name: 'Guest Management',
        category: 'Catering & Hospitality',
        categoryKey: 'catering',
        description: 'Attendee hospitality, VIP lounge concierges, protocol escort, and personalized care.',
        defaultBudget: 350,
      },
      {
        id: 'srv-cat-04',
        name: 'Travel & Accommodation',
        category: 'Catering & Hospitality',
        categoryKey: 'catering',
        description: 'Hotel room block booking, shuttle coordination, and guest arrival logistics.',
        defaultBudget: 500,
      },
    ],
  },
  {
    key: 'technical',
    title: 'Technical & Audiovisual',
    icon: '⚡',
    services: [
      {
        id: 'srv-tech-01',
        name: 'Audiovisual (AV) Services',
        category: 'Technical & Audiovisual',
        categoryKey: 'technical',
        description: 'High-power PA systems, 4K projection, LED video walls, and switcher operation.',
        defaultBudget: 650,
      },
      {
        id: 'srv-tech-02',
        name: 'Sound & Lighting',
        category: 'Technical & Audiovisual',
        categoryKey: 'technical',
        description: 'Acoustic engineering, wireless mic arrays, intelligent moving heads, and spotlighting.',
        defaultBudget: 550,
      },
      {
        id: 'srv-tech-03',
        name: 'Technical Direction',
        category: 'Technical & Audiovisual',
        categoryKey: 'technical',
        description: 'Run-of-show execution, stage cueing, teleprompter control, and intercom orchestration.',
        defaultBudget: 500,
      },
      {
        id: 'srv-tech-04',
        name: 'Live Streaming Services',
        category: 'Technical & Audiovisual',
        categoryKey: 'technical',
        description: 'Broadcast-grade multi-cam capture, RTMP encoding, hybrid attendee feeds, and recording.',
        defaultBudget: 450,
      },
      {
        id: 'srv-tech-05',
        name: 'Equipment Rental',
        category: 'Technical & Audiovisual',
        categoryKey: 'technical',
        description: 'Staging risers, trussing, backline gear, microphone packages, and lighting rigs.',
        defaultBudget: 600,
      },
    ],
  },
  {
    key: 'entertainment',
    title: 'Entertainment & Content',
    icon: '🎭',
    services: [
      {
        id: 'srv-ent-01',
        name: 'Entertainment & Talent',
        category: 'Entertainment & Content',
        categoryKey: 'entertainment',
        description: 'Live bands, DJs, keynote speakers, master of ceremonies (MC), and specialty acts.',
        defaultBudget: 750,
      },
      {
        id: 'srv-ent-02',
        name: 'Photography & Videography',
        category: 'Entertainment & Content',
        categoryKey: 'entertainment',
        description: 'Documentary style photography, cinematic highlight reels, drone shots, and rush edits.',
        defaultBudget: 450,
      },
      {
        id: 'srv-ent-03',
        name: 'Content Creation',
        category: 'Entertainment & Content',
        categoryKey: 'entertainment',
        description: 'Vertical short-form video, event reels, motion graphics, and presentation decks.',
        defaultBudget: 300,
      },
      {
        id: 'srv-ent-04',
        name: 'Social Media Management',
        category: 'Entertainment & Content',
        categoryKey: 'entertainment',
        description: 'Real-time social storytelling, community engagement, hashtag campaigns, and livestream clips.',
        defaultBudget: 350,
      },
    ],
  },
  {
    key: 'registration',
    title: 'Registration & Operations',
    icon: '📋',
    services: [
      {
        id: 'srv-reg-01',
        name: 'Registration & Check-in Services',
        category: 'Registration & Operations',
        categoryKey: 'registration',
        description: 'QR fast pass check-in, on-demand badge printing, credential validation, and attendance tallies.',
        defaultBudget: 300,
      },
      {
        id: 'srv-reg-02',
        name: 'Ticketing Services',
        category: 'Registration & Operations',
        categoryKey: 'registration',
        description: 'Online ticket tiers, box office management, refund handling, and gate access scanners.',
        defaultBudget: 350,
      },
      {
        id: 'srv-reg-03',
        name: 'Staffing & Human Resources',
        category: 'Registration & Operations',
        categoryKey: 'registration',
        description: 'Ushers, brand ambassadors, stage hands, security personnel, and shift supervisors.',
        defaultBudget: 500,
      },
      {
        id: 'srv-reg-04',
        name: 'Transportation & Logistics',
        category: 'Registration & Operations',
        categoryKey: 'registration',
        description: 'Freight load-in/out, executive transport, golf cart shuttles, and freight tracking.',
        defaultBudget: 450,
      },
      {
        id: 'srv-reg-05',
        name: 'Security Services',
        category: 'Registration & Operations',
        categoryKey: 'registration',
        description: 'Licensed security guards, metal detection, crowd flow management, and perimeter monitoring.',
        defaultBudget: 400,
      },
    ],
  },
  {
    key: 'marketing',
    title: 'Marketing & Sponsorship',
    icon: '📢',
    services: [
      {
        id: 'srv-mkt-01',
        name: 'Event Marketing & Promotion',
        category: 'Marketing & Sponsorship',
        categoryKey: 'marketing',
        description: 'Multi-channel advertising, digital campaigns, email sequences, and press releases.',
        defaultBudget: 450,
      },
      {
        id: 'srv-mkt-02',
        name: 'Sponsorship Services',
        category: 'Marketing & Sponsorship',
        categoryKey: 'marketing',
        description: 'Sponsor prospectus authoring, booth package sales, activation oversight, and ROI metrics.',
        defaultBudget: 500,
      },
      {
        id: 'srv-mkt-03',
        name: 'Guest List Management',
        category: 'Marketing & Sponsorship',
        categoryKey: 'marketing',
        description: 'Attendee database maintenance, RSVP tracking, VIP confirmations, and reminder dispatches.',
        defaultBudget: 250,
      },
    ],
  },
  {
    key: 'post_event',
    title: 'Post-Event',
    icon: '🏁',
    services: [
      {
        id: 'srv-post-01',
        name: 'Teardown & Demobilization',
        category: 'Post-Event',
        categoryKey: 'post_event',
        description: 'Structured load-out, staging dismantling, gear inventory checks, and venue hand-off.',
        defaultBudget: 350,
      },
      {
        id: 'srv-post-02',
        name: 'Event Evaluation',
        category: 'Post-Event',
        categoryKey: 'post_event',
        description: 'Post-event debrief, attendee survey analytics, budget reconciliation, and ROI report cards.',
        defaultBudget: 250,
      },
    ],
  },
];

// Flat array of all 32 services
export const ALL_EVENT_SERVICES: EventServiceItem[] = EVENT_SERVICE_CATEGORIES.flatMap(
  cat => cat.services
);

export const CATEGORY_TITLES = EVENT_SERVICE_CATEGORIES.map(c => c.title);

export const servicesCatalog = {
  getAllCategories: (): EventServiceCategory[] => EVENT_SERVICE_CATEGORIES,

  getAllServices: (): EventServiceItem[] => ALL_EVENT_SERVICES,

  getServicesByCategory: (categoryKey: ServiceCategoryKey): EventServiceItem[] => {
    const found = EVENT_SERVICE_CATEGORIES.find(c => c.key === categoryKey);
    return found ? found.services : [];
  },

  getServicesByCategoryTitle: (categoryTitle: string): EventServiceItem[] => {
    const found = EVENT_SERVICE_CATEGORIES.find(c => c.title === categoryTitle);
    return found ? found.services : [];
  },

  findServiceByName: (name: string): EventServiceItem | undefined => {
    return ALL_EVENT_SERVICES.find(s => s.name.toLowerCase() === name.toLowerCase());
  },

  searchServices: (query: string): EventServiceItem[] => {
    const clean = query.trim().toLowerCase();
    if (!clean) return ALL_EVENT_SERVICES;
    return ALL_EVENT_SERVICES.filter(
      s =>
        s.name.toLowerCase().includes(clean) ||
        s.category.toLowerCase().includes(clean) ||
        s.description.toLowerCase().includes(clean)
    );
  },
};

export default servicesCatalog;
