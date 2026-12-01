/**
 * Admin Console data models and business logic (Screens A1–A6).
 * Pure TypeScript functions, safe for Node.js test runner and browser.
 */

export type AdminRole = 'Owner' | 'Manager' | 'Scheduler' | 'Finance';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  lastActive: string;
  status: 'Active' | 'Invited';
}

export interface AdminAttentionItem {
  id: string;
  title: string;
  subtitle: string;
  actionLabel: string;
  actionType: 'resend' | 'review' | 'update' | 'error';
  resolved?: boolean;
}

export interface AdminActivityItem {
  id: string;
  member: string;
  action: string;
  time: string;
  category: 'Booking' | 'Permissions' | 'Payment' | 'Partners' | 'Calendar' | 'Error';
  beforeValue?: string;
  afterValue?: string;
  affectedEntity?: string;
  affectedLink?: string;
}

export interface AdminOverviewStats {
  businessName: string;
  planName: string;
  planRenewalDate: string;
  activeSeats: number;
  totalSeats: number;
  eventsThisMonth: number;
  eventsAwaitingConfirmation: number;
  outstandingBalanceINR: number;
  overdueInvoicesCount: number;
  quoteApprovalThresholdINR: number;
}

export interface RolePermissionRule {
  id: string;
  label: string;
  owner: boolean;
  manager: boolean;
  scheduler: boolean;
  finance: boolean;
}

export const ADMIN_APPROVAL_THRESHOLD_INR = 400000; // ₹4,00,000 limit as specified in A1 & A2

export const INITIAL_ADMIN_STATS: AdminOverviewStats = {
  businessName: 'Northwind Events',
  planName: 'Business plan',
  planRenewalDate: 'Jan 12, 2027',
  activeSeats: 14,
  totalSeats: 20,
  eventsThisMonth: 36,
  eventsAwaitingConfirmation: 5,
  outstandingBalanceINR: 388000,
  overdueInvoicesCount: 1,
  quoteApprovalThresholdINR: ADMIN_APPROVAL_THRESHOLD_INR,
};

export const INITIAL_ATTENTION_ITEMS: AdminAttentionItem[] = [
  {
    id: 'att-1',
    title: '3 pending invitations',
    subtitle: 'Sent over 7 days ago',
    actionLabel: 'Resend',
    actionType: 'resend',
  },
  {
    id: 'att-2',
    title: 'Approval request: quote above ₹4,00,000',
    subtitle: 'From Priya S. · Harbor Legal job',
    actionLabel: 'Review',
    actionType: 'review',
  },
  {
    id: 'att-3',
    title: 'Payment method expires Dec 31',
    subtitle: 'Card ending 4421',
    actionLabel: 'Update',
    actionType: 'update',
  },
  {
    id: 'att-4',
    title: 'Calendar sync error',
    subtitle: 'Outlook disconnected for 2 users',
    actionLabel: 'Error',
    actionType: 'error',
  },
];

export const INITIAL_RECENT_ACTIVITY: AdminActivityItem[] = [
  {
    id: 'act-1',
    member: 'Rahul M.',
    action: 'accepted a booking: Launch AV, Kestrel Group',
    time: '9:12',
    category: 'Booking',
  },
  {
    id: 'act-2',
    member: 'Meera K.',
    action: 'Changed Anita D. from Manager to Scheduler',
    time: 'Yesterday',
    category: 'Permissions',
  },
  {
    id: 'act-3',
    member: 'Priya S.',
    action: 'Sent invoice #1042 to Delta Freight, ₹1,52,000',
    time: 'Yesterday',
    category: 'Payment',
  },
  {
    id: 'act-4',
    member: 'Meera K.',
    action: 'Added Kestrel Group to saved partners',
    time: 'Nov 19',
    category: 'Partners',
  },
];

/**
 * 17 Team Members (14 Active, 3 Invited) strictly matching PDF Screen A2 specifications
 */
export const INITIAL_TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'tm-1',
    name: 'Meera K.',
    email: 'meera@northwind.com',
    role: 'Owner',
    lastActive: 'Today',
    status: 'Active',
  },
  {
    id: 'tm-2',
    name: 'Rahul M.',
    email: 'rahul@northwind.com',
    role: 'Manager',
    lastActive: 'Today',
    status: 'Active',
  },
  {
    id: 'tm-3',
    name: 'Anita D.',
    email: 'anita@northwind.com',
    role: 'Scheduler',
    lastActive: 'Yesterday',
    status: 'Active',
  },
  {
    id: 'tm-4',
    name: 'Priya S.',
    email: 'priya@northwind.com',
    role: 'Finance',
    lastActive: '2 days ago',
    status: 'Active',
  },
  {
    id: 'tm-5',
    name: 'sam@northwind.com',
    email: 'sam@northwind.com',
    role: 'Scheduler',
    lastActive: 'Never',
    status: 'Invited',
  },
  {
    id: 'tm-6',
    name: 'Arjun P.',
    email: 'arjun@northwind.com',
    role: 'Scheduler',
    lastActive: '3 days ago',
    status: 'Active',
  },
  {
    id: 'tm-7',
    name: 'Kavita N.',
    email: 'kavita@northwind.com',
    role: 'Scheduler',
    lastActive: '4 days ago',
    status: 'Active',
  },
  {
    id: 'tm-8',
    name: 'Sanjay R.',
    email: 'sanjay@northwind.com',
    role: 'Manager',
    lastActive: '5 days ago',
    status: 'Active',
  },
  {
    id: 'tm-9',
    name: 'Deepa T.',
    email: 'deepa@northwind.com',
    role: 'Scheduler',
    lastActive: 'Nov 15',
    status: 'Active',
  },
  {
    id: 'tm-10',
    name: 'Vikram B.',
    email: 'vikram@northwind.com',
    role: 'Finance',
    lastActive: 'Nov 14',
    status: 'Active',
  },
  {
    id: 'tm-11',
    name: 'Pooja S.',
    email: 'pooja@northwind.com',
    role: 'Scheduler',
    lastActive: 'Nov 12',
    status: 'Active',
  },
  {
    id: 'tm-12',
    name: 'Rohan J.',
    email: 'rohan@northwind.com',
    role: 'Scheduler',
    lastActive: 'Nov 10',
    status: 'Active',
  },
  {
    id: 'tm-13',
    name: 'Sneha G.',
    email: 'sneha@northwind.com',
    role: 'Scheduler',
    lastActive: 'Nov 08',
    status: 'Active',
  },
  {
    id: 'tm-14',
    name: 'Amit C.',
    email: 'amit@northwind.com',
    role: 'Scheduler',
    lastActive: 'Nov 05',
    status: 'Active',
  },
  {
    id: 'tm-15',
    name: 'tarun@northwind.com',
    email: 'tarun@northwind.com',
    role: 'Scheduler',
    lastActive: 'Never',
    status: 'Invited',
  },
  {
    id: 'tm-16',
    name: 'leela@northwind.com',
    email: 'leela@northwind.com',
    role: 'Manager',
    lastActive: 'Never',
    status: 'Invited',
  },
  {
    id: 'tm-17',
    name: 'Karan M.',
    email: 'karan@northwind.com',
    role: 'Scheduler',
    lastActive: 'Nov 01',
    status: 'Active',
  },
];

/**
 * 5 Permissions by Role rules strictly matching PDF Screen A2 specifications
 */
export const ROLE_PERMISSIONS_MATRIX: RolePermissionRule[] = [
  {
    id: 'perm-calendar',
    label: 'Manage calendar and events',
    owner: true,
    manager: true,
    scheduler: true,
    finance: false,
  },
  {
    id: 'perm-quotes',
    label: 'Post requests and send quotes',
    owner: true,
    manager: true,
    scheduler: false,
    finance: false,
  },
  {
    id: 'perm-approvals',
    label: 'Approve quotes above limit',
    owner: true,
    manager: true,
    scheduler: false,
    finance: false,
  },
  {
    id: 'perm-invoices',
    label: 'View invoices and payments',
    owner: true,
    manager: true,
    scheduler: false,
    finance: true,
  },
  {
    id: 'perm-team-billing',
    label: 'Manage team and billing',
    owner: true,
    manager: false,
    scheduler: false,
    finance: false,
  },
];

/**
 * Filters team members by keyword (name or email) and role tab filter
 */
export function filterTeamMembers(
  members: TeamMember[],
  query: string,
  filterTab: string
): TeamMember[] {
  return members.filter((member) => {
    // Role / status filter
    if (filterTab === 'Owners' && member.role !== 'Owner') return false;
    if (filterTab === 'Managers' && member.role !== 'Manager') return false;
    if (filterTab === 'Schedulers' && member.role !== 'Scheduler') return false;
    if (filterTab === 'Finance' && member.role !== 'Finance') return false;
    if (filterTab === 'Invited' && member.status !== 'Invited') return false;

    // Search query filter
    if (query.trim()) {
      const q = query.toLowerCase();
      const matchName = member.name.toLowerCase().includes(q);
      const matchEmail = member.email.toLowerCase().includes(q);
      if (!matchName && !matchEmail) return false;
    }

    return true;
  });
}

/**
 * Check if a role possesses a specific permission
 */
export function checkRolePermission(role: AdminRole, permissionId: string): boolean {
  const perm = ROLE_PERMISSIONS_MATRIX.find((p) => p.id === permissionId);
  if (!perm) return false;
  const roleKey = role.toLowerCase() as 'owner' | 'manager' | 'scheduler' | 'finance';
  return Boolean(perm[roleKey]);
}

/**
 * Format currency amounts in Indian Rupees (INR)
 * Example: 388000 -> "₹3,88,000"
 */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount).replace(/\s/g, '');
}

/**
 * Calculates seat utilization percentage
 */
export function calculateSeatPercentage(active: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((active / total) * 100));
}

/**
 * Validates whether a quote exceeds the member's threshold and requires admin approval (Wireframe A1, A2, M5)
 */
export function quoteRequiresAdminApproval(
  quoteAmountINR: number,
  thresholdINR: number = ADMIN_APPROVAL_THRESHOLD_INR
): boolean {
  return quoteAmountINR > thresholdINR;
}

export interface AdminBillingPlan {
  name: string;
  ratePerSeatMonthlyINR: number;
  billingCycle: 'annually' | 'monthly';
  seatsUsed: number;
  seatsTotal: number;
  renewalDate: string;
  proratedNote: string;
}

export interface AdminMarketplaceFees {
  serviceFeePercent: number;
  feesThisMonthINR: number;
  payoutAccountLabel: string;
  payoutStatus: 'Active' | 'Paused';
}

export interface AdminPaymentMethod {
  cardType: string;
  last4: string;
  expiry: string;
  status: 'Expiring' | 'Valid' | 'Expired';
}

export interface AdminPlatformInvoice {
  id: string;
  invoiceNumber: string;
  date: string;
  amountINR: number;
  status: 'Paid' | 'Pending';
}

export const INITIAL_BILLING_PLAN: AdminBillingPlan = {
  name: 'Business',
  ratePerSeatMonthlyINR: 2320,
  billingCycle: 'annually',
  seatsUsed: 14,
  seatsTotal: 20,
  renewalDate: 'Jan 12, 2027',
  proratedNote: 'Renews Jan 12, 2027. Adding a seat is prorated for the rest of the term.',
};

export const INITIAL_MARKETPLACE_FEES: AdminMarketplaceFees = {
  serviceFeePercent: 3,
  feesThisMonthINR: 16960,
  payoutAccountLabel: 'bank account ending 7730',
  payoutStatus: 'Active',
};

export const INITIAL_PAYMENT_METHOD: AdminPaymentMethod = {
  cardType: 'Card',
  last4: '4421',
  expiry: '12/2026',
  status: 'Expiring',
};

export const INITIAL_PLATFORM_INVOICES: AdminPlatformInvoice[] = [
  {
    id: 'inv-2026-11',
    invoiceNumber: '#2026-11',
    date: 'Nov 12',
    amountINR: 32480,
    status: 'Paid',
  },
  {
    id: 'inv-2026-10',
    invoiceNumber: '#2026-10',
    date: 'Oct 12',
    amountINR: 32480,
    status: 'Paid',
  },
  {
    id: 'inv-2026-09',
    invoiceNumber: '#2026-09',
    date: 'Sep 12',
    amountINR: 30160,
    status: 'Paid',
  },
];

/**
 * Calculates monthly plan subscription cost based on active seats
 * Example: 14 seats * ₹2,320 = ₹32,480
 */
export function calculatePlanMonthlyTotal(seats: number, ratePerSeatINR: number = 2320): number {
  return seats * ratePerSeatINR;
}

/**
 * Calculates 3% platform marketplace fee on a completed booking
 * Example: ₹1,52,000 * 3% = ₹4,560
 */
export function calculateMarketplaceFee(bookingAmountINR: number, feePercent: number = 3): number {
  return Math.round((bookingAmountINR * feePercent) / 100);
}

/**
 * 6 Core Audit Trail entries strictly matching Screen A4 (PDF Page 23)
 */
export const INITIAL_AUDIT_LOG_ITEMS: AdminActivityItem[] = [
  {
    id: 'log-1',
    time: 'Nov 21, 09:12',
    member: 'Rahul M.',
    action: 'Accepted booking: Launch AV, Kestrel Group',
    category: 'Booking',
    beforeValue: 'Status: Pending response [O]',
    afterValue: 'Status: Confirmed booking [B]',
    affectedEntity: 'Booking BK-2041 (Launch AV)',
    affectedLink: '/(auth)/calendar',
  },
  {
    id: 'log-2',
    time: 'Nov 20, 17:40',
    member: 'Meera K.',
    action: 'Changed Anita D. from Manager to Scheduler',
    category: 'Permissions',
    beforeValue: 'Role: Manager (approval quotes up to ₹4,00,000)',
    afterValue: 'Role: Scheduler (calendar view and scheduling only)',
    affectedEntity: 'Anita D. (anita@northwind.com)',
    affectedLink: '/(admin)/team',
  },
  {
    id: 'log-3',
    time: 'Nov 20, 11:05',
    member: 'Priya S.',
    action: 'Sent invoice #1042 to Delta Freight, ₹1,52,000',
    category: 'Payment',
    beforeValue: 'Invoice status: Draft',
    afterValue: 'Invoice status: Sent (overdue after Nov 15)',
    affectedEntity: 'Invoice #1042',
    affectedLink: '/(admin)/billing',
  },
  {
    id: 'log-4',
    time: 'Nov 19, 15:22',
    member: 'Meera K.',
    action: 'Added Kestrel Group to saved partners',
    category: 'Partners',
    beforeValue: 'Saved partner: No',
    afterValue: 'Saved partner: Yes (preferred directory listing)',
    affectedEntity: 'Partner: Kestrel Group',
    affectedLink: '/(auth)/providers',
  },
  {
    id: 'log-5',
    time: 'Nov 19, 10:48',
    member: 'Anita D.',
    action: 'Edited availability: blocked Nov 25, 11:00',
    category: 'Calendar',
    beforeValue: 'Slot Nov 25 11:00-13:00: Open to book',
    afterValue: 'Slot Nov 25 11:00-13:00: Blocked (Unavailable)',
    affectedEntity: 'Calendar slot Nov 25',
    affectedLink: '/(auth)/calendar',
  },
  {
    id: 'log-6',
    time: 'Nov 18, 08:30',
    member: 'System',
    action: 'Outlook sync failed for 2 users',
    category: 'Error',
    beforeValue: 'Integration status: Connected',
    afterValue: 'Integration status: OAuth token expired (2 members need re-auth)',
    affectedEntity: 'Integration: Outlook Calendar',
    affectedLink: '/(admin)/integrations',
  },
];

/**
 * Filters audit activity log items by search keyword, member, category, and date range
 */
export function filterActivityLogs(
  items: AdminActivityItem[],
  query: string,
  memberFilter: string,
  categoryFilter: string,
  dateRangeFilter: string
): AdminActivityItem[] {
  return items.filter((item) => {
    // Member filter
    if (memberFilter && memberFilter !== 'All members') {
      if (item.member !== memberFilter) return false;
    }

    // Category filter
    if (categoryFilter && categoryFilter !== 'All categories') {
      if (item.category !== categoryFilter) return false;
    }

    // Date range filter
    if (dateRangeFilter === 'Last 24 hours') {
      if (!item.time.includes('Nov 21')) return false;
    }

    // Search query
    if (query.trim()) {
      const q = query.toLowerCase();
      const matchAction = item.action.toLowerCase().includes(q);
      const matchMember = item.member.toLowerCase().includes(q);
      const matchCat = item.category.toLowerCase().includes(q);
      if (!matchAction && !matchMember && !matchCat) return false;
    }

    return true;
  });
}

/**
 * Exports audit activity log items to standard RFC 4180 CSV format
 */
export function exportActivityLogsToCSV(items: AdminActivityItem[]): string {
  const headers = ['When', 'Member', 'Action', 'Category', 'Before', 'After', 'Affected Entity'];
  const rows = items.map((i) => [
    `"${i.time}"`,
    `"${i.member}"`,
    `"${i.action.replace(/"/g, '""')}"`,
    `"${i.category}"`,
    `"${(i.beforeValue || '').replace(/"/g, '""')}"`,
    `"${(i.afterValue || '').replace(/"/g, '""')}"`,
    `"${(i.affectedEntity || '').replace(/"/g, '""')}"`,
  ]);
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export type IntegrationCategory = 'Calendar' | 'Accounting' | 'Communication';

export interface AdminIntegrationItem {
  id: string;
  name: string;
  icon: string;
  category: IntegrationCategory;
  subtitle: string;
  status: 'Connected' | 'Needs attention' | 'Not connected';
  actionLabel: 'Manage' | 'Reconnect' | 'Connect';
}

export interface AdminSyncRules {
  createCalendarEntriesForConfirmed: boolean;
  includePendingAsTentative: boolean;
  blockAvailabilityWhenBusyElsewhere: boolean;
}

export const INITIAL_INTEGRATIONS: AdminIntegrationItem[] = [
  {
    id: 'int-google',
    name: 'Google Calendar',
    icon: 'G',
    category: 'Calendar',
    subtitle: 'Two-way sync for 9 members',
    status: 'Connected',
    actionLabel: 'Manage',
  },
  {
    id: 'int-outlook',
    name: 'Outlook Calendar',
    icon: 'O',
    category: 'Calendar',
    subtitle: '2 members need to sign in again',
    status: 'Needs attention',
    actionLabel: 'Reconnect',
  },
  {
    id: 'int-accounting',
    name: 'Accounting software',
    icon: 'Q',
    category: 'Accounting',
    subtitle: 'Send paid invoices to your ledger',
    status: 'Not connected',
    actionLabel: 'Connect',
  },
  {
    id: 'int-chat',
    name: 'Team chat',
    icon: 'S',
    category: 'Communication',
    subtitle: 'Post booking updates to a channel',
    status: 'Not connected',
    actionLabel: 'Connect',
  },
];

export const INITIAL_SYNC_RULES: AdminSyncRules = {
  createCalendarEntriesForConfirmed: true,
  includePendingAsTentative: false,
  blockAvailabilityWhenBusyElsewhere: true,
};

/**
 * Filter integrations by category tab
 */
export function filterIntegrations(
  items: AdminIntegrationItem[],
  tab: string
): AdminIntegrationItem[] {
  if (!tab || tab === 'All') return items;
  return items.filter((item) => item.category === tab);
}

export type MarketplaceVisibility = 'Public' | 'Saved partners only' | 'Hidden';

export interface AdminAccountSettings {
  businessName: string;
  gstin: string;
  industry: string;
  serviceArea: string;
  publicDescription: string;
  marketplaceVisibility: MarketplaceVisibility;
  timezone: string;
  currency: string;
  workingHours: string;
  requireTwoStepSignIn: boolean;
  singleSignOnConfigured: boolean;
  sessionTimeoutHours: number;
  notifyQuoteApprovalRequests: boolean;
  notifyOverdueInvoices: boolean;
  notifyWeeklyAccountSummary: boolean;
}

export const INITIAL_ACCOUNT_SETTINGS: AdminAccountSettings = {
  businessName: 'Northwind Events',
  gstin: '29ABCDE1234F1Z5',
  industry: 'Event services',
  serviceArea: 'Bengaluru and Mysuru',
  publicDescription: 'Full-service event production, AV, and catering for corporate clients.',
  marketplaceVisibility: 'Public',
  timezone: 'India Standard Time',
  currency: 'INR (₹)',
  workingHours: 'Mon to Fri, 09:00 – 18:00',
  requireTwoStepSignIn: true,
  singleSignOnConfigured: false,
  sessionTimeoutHours: 8,
  notifyQuoteApprovalRequests: true,
  notifyOverdueInvoices: true,
  notifyWeeklyAccountSummary: false,
};

/**
 * Validates whether an account can be closed (Danger Zone rule: open bookings must be resolved first)
 */
export function canCloseAccount(openBookingsCount: number): { allowed: boolean; reason?: string } {
  if (openBookingsCount > 0) {
    return {
      allowed: false,
      reason: `Cannot close account with ${openBookingsCount} active/unresolved bookings. All open bookings must be completed or cancelled first.`,
    };
  }
  return { allowed: true };
}




