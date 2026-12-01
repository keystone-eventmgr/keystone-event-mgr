/**
 * Mobile Companion Suite: Screen M5 (High-Value Quote Admin Approval Intercept) - Business Logic & Data Models
 * Wireframe reference: Screen M5 (Page 26 of Brightbook wireframes)
 * 
 * Wireframe specifications:
 * - Header: ‹ Approval request
 * - Banner: "Quote above limit"
 * - Metrics:
 *   - Quote total: ₹4,32,000
 *   - Your limit: ₹4,00,000
 *   - Event: Dec 4, 13:00 (Client briefing AV setup)
 * - Input: "Add a note (optional)" with sample "Approved, please proceed"
 * - Actions: [Approve] | [Decline]
 * - Direct one-tap admin approval without requiring a desktop login
 */

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const ADMIN_APPROVAL_THRESHOLD = 400000;

export interface MobileApprovalItem {
  id: string;
  quoteTotal: number;
  adminLimit: number;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  client: string;
  submittedBy: string;
  status: 'pending_approval' | 'approved' | 'declined';
  approvalNote?: string;
  declineReason?: string;
  processedAt?: string;
}

export const SEED_MOBILE_APPROVAL: MobileApprovalItem = {
  id: 'appr-quote-432',
  quoteTotal: 432000,
  adminLimit: ADMIN_APPROVAL_THRESHOLD,
  eventTitle: 'Client briefing AV setup',
  eventDate: 'Dec 4',
  eventTime: '13:00',
  client: 'Harbor Legal',
  submittedBy: 'Rahul M. (Technician)',
  status: 'pending_approval',
};

export function getMobileApprovalItem(): MobileApprovalItem {
  return { ...SEED_MOBILE_APPROVAL };
}

export function approveHighValueQuote(
  item: MobileApprovalItem,
  note: string = 'Approved, please proceed'
): MobileApprovalItem {
  return {
    ...item,
    status: 'approved',
    approvalNote: note.trim(),
    processedAt: new Date().toISOString(),
  };
}

export function declineHighValueQuote(
  item: MobileApprovalItem,
  reason: string
): MobileApprovalItem {
  return {
    ...item,
    status: 'declined',
    declineReason: reason.trim(),
    processedAt: new Date().toISOString(),
  };
}
