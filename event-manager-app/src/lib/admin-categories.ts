/**
 * Admin Categories & Sub-categories Domain Models, Seed Data & Validation
 * Supports strict separation between:
 *  - Master Admin ('master'): Global platform-wide taxonomy & base rates
 *  - Partner Admin ('partner'): Organization-specific categories, sub-categories & custom rates
 */
import { EVENT_SERVICE_CATEGORIES } from './services.ts';

export type CategoryScope = 'master' | 'partner';

export interface AdminCategoryRecord {
  id: string;
  scope: CategoryScope;
  ownerId: string; // 'platform' for Master Admin, organization/partner ID for Partner Admin
  key: string;
  title: string;
  icon: string;
  description: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminSubcategoryRecord {
  id: string;
  categoryId: string;
  scope: CategoryScope;
  ownerId: string;
  name: string;
  description: string;
  defaultBudget: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CategoryValidationResult {
  valid: boolean;
  error?: string;
}

export function slugifyCategoryKey(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || `cat_${Date.now().toString(36)}`;
}

export function validateCategoryInput(title: string): CategoryValidationResult {
  const clean = title.trim();
  if (clean.length < 2) {
    return { valid: false, error: 'Category name must be at least 2 characters.' };
  }
  return { valid: true };
}

export function validateSubcategoryInput(name: string, budget: number): CategoryValidationResult {
  const clean = name.trim();
  if (clean.length < 2) {
    return { valid: false, error: 'Sub-category name must be at least 2 characters.' };
  }
  if (Number.isNaN(budget) || budget < 0) {
    return { valid: false, error: 'Default budget / rate must be 0 or greater.' };
  }
  return { valid: true };
}

export const MASTER_SEED_CATEGORIES: AdminCategoryRecord[] = EVENT_SERVICE_CATEGORIES.map(
  (cat, idx) => ({
    id: `mcat-${cat.key}`,
    scope: 'master',
    ownerId: 'platform',
    key: cat.key,
    title: cat.title,
    icon: cat.icon,
    description: `Global ${cat.title} standards & service taxonomy (${cat.services.length} sub-categories).`,
    isActive: true,
    sortOrder: idx + 1,
    createdAt: new Date('2026-11-01T00:00:00Z'),
    updatedAt: new Date('2026-11-01T00:00:00Z'),
  })
);

export const MASTER_SEED_SUBCATEGORIES: AdminSubcategoryRecord[] =
  EVENT_SERVICE_CATEGORIES.flatMap((cat) =>
    cat.services.map((srv) => ({
      id: srv.id,
      categoryId: `mcat-${cat.key}`,
      scope: 'master',
      ownerId: 'platform',
      name: srv.name,
      description: srv.description,
      defaultBudget: srv.defaultBudget,
      isActive: true,
      createdAt: new Date('2026-11-01T00:00:00Z'),
      updatedAt: new Date('2026-11-01T00:00:00Z'),
    }))
  );

export const PARTNER_SEED_CATEGORIES: AdminCategoryRecord[] = [
  {
    id: 'pcat-av-packages',
    scope: 'partner',
    ownerId: 'user-001',
    key: 'partner_av_packages',
    title: 'Northwind Custom AV Packages',
    icon: '🎛️',
    description: 'Turnkey Bengaluru conference & launch AV rigs curated by Northwind Events.',
    isActive: true,
    sortOrder: 1,
    createdAt: new Date('2026-11-10T00:00:00Z'),
    updatedAt: new Date('2026-11-10T00:00:00Z'),
  },
  {
    id: 'pcat-stage-lighting',
    scope: 'partner',
    ownerId: 'user-001',
    key: 'partner_stage_lighting',
    title: 'Stage Rigging & Hybrid Production',
    icon: '💡',
    description: 'Custom stage trusses, LED walls, and multi-camera live broadcast bundles.',
    isActive: true,
    sortOrder: 2,
    createdAt: new Date('2026-11-12T00:00:00Z'),
    updatedAt: new Date('2026-11-12T00:00:00Z'),
  },
  {
    id: 'pcat-vip-hospitality',
    scope: 'partner',
    ownerId: 'user-001',
    key: 'partner_vip_hospitality',
    title: 'Corporate VIP Lounge Add-ons',
    icon: '🥂',
    description: 'Preferred partner hospitality desks, check-in tablets, and concierge support.',
    isActive: true,
    sortOrder: 3,
    createdAt: new Date('2026-11-15T00:00:00Z'),
    updatedAt: new Date('2026-11-15T00:00:00Z'),
  },
];

export const PARTNER_SEED_SUBCATEGORIES: AdminSubcategoryRecord[] = [
  {
    id: 'psub-01',
    categoryId: 'pcat-av-packages',
    scope: 'partner',
    ownerId: 'user-001',
    name: '80-Guest Executive Briefing AV Kit',
    description: 'Laser projector, 2 Shure wireless mics, power strips & dedicated on-site technician.',
    defaultBudget: 152000,
    isActive: true,
    createdAt: new Date('2026-11-10T00:00:00Z'),
    updatedAt: new Date('2026-11-10T00:00:00Z'),
  },
  {
    id: 'psub-02',
    categoryId: 'pcat-av-packages',
    scope: 'partner',
    ownerId: 'user-001',
    name: 'Townhall Wireless Audio Bundle',
    description: 'Dual PA array, 4 handheld mics, digital mixer, and acoustic soundcheck.',
    defaultBudget: 96000,
    isActive: true,
    createdAt: new Date('2026-11-11T00:00:00Z'),
    updatedAt: new Date('2026-11-11T00:00:00Z'),
  },
  {
    id: 'psub-03',
    categoryId: 'pcat-stage-lighting',
    scope: 'partner',
    ownerId: 'user-001',
    name: '3x2m 4K LED Backdrop Wall',
    description: 'Modular P2.6 indoor LED panels with Novastar controller and SDI video routing.',
    defaultBudget: 185000,
    isActive: true,
    createdAt: new Date('2026-11-12T00:00:00Z'),
    updatedAt: new Date('2026-11-12T00:00:00Z'),
  },
  {
    id: 'psub-04',
    categoryId: 'pcat-stage-lighting',
    scope: 'partner',
    ownerId: 'user-001',
    name: 'Multi-Cam Live Stream Rig',
    description: '3-camera HD/4K switching, dedicated bonded internet uplink & recording.',
    defaultBudget: 115000,
    isActive: true,
    createdAt: new Date('2026-11-14T00:00:00Z'),
    updatedAt: new Date('2026-11-14T00:00:00Z'),
  },
  {
    id: 'psub-05',
    categoryId: 'pcat-vip-hospitality',
    scope: 'partner',
    ownerId: 'user-001',
    name: 'QR Fast-Pass Check-In Desk',
    description: '2 tablet kiosks, thermal badge printers, and bilingual hospitality host.',
    defaultBudget: 48000,
    isActive: true,
    createdAt: new Date('2026-11-15T00:00:00Z'),
    updatedAt: new Date('2026-11-15T00:00:00Z'),
  },
];

export function filterAdminCategories(
  categories: AdminCategoryRecord[],
  subcategories: AdminSubcategoryRecord[],
  query: string,
  statusFilter: 'all' | 'active' | 'inactive' = 'all'
): AdminCategoryRecord[] {
  const clean = query.trim().toLowerCase();
  return categories
    .filter((cat) => {
      if (statusFilter === 'active' && !cat.isActive) return false;
      if (statusFilter === 'inactive' && cat.isActive) return false;
      if (!clean) return true;
      const matchesCat =
        cat.title.toLowerCase().includes(clean) ||
        cat.description.toLowerCase().includes(clean) ||
        cat.key.toLowerCase().includes(clean);
      const matchesSub = subcategories.some(
        (sub) =>
          sub.categoryId === cat.id &&
          (sub.name.toLowerCase().includes(clean) ||
            sub.description.toLowerCase().includes(clean))
      );
      return matchesCat || matchesSub;
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function formatCategoryBudgetINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
