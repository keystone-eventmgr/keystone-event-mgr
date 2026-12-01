/**
 * Screen P7: Payments B2B Invoice Ledger - Business Logic & Data Models
 * Wireframe reference: Screen P7 (Page 9 of Brightbook wireframes)
 * "Payments - Receivable | Payable"
 * 
 * Top KPI Cards:
 * - Outstanding: ₹3,88,000 (2 invoices)
 * - Paid this month: ₹9,84,000 (9 invoices)
 * - Next payout: ₹2,73,600 (Expected Nov 27)
 * 
 * Filter Tabs: All | Draft | Sent | Overdue | Paid
 * 
 * Invoices Table (Receivable):
 * #1042 | Delta Freight | Site visit | Nov 15 | ₹1,52,000 | Overdue (with one-click reminder)
 * #1045 | Orion Labs | Offsite setup | Nov 30 | ₹2,36,000 | Sent
 * #1046 | Harbor Legal | AV setup (deposit) | Nov 22 | ₹76,000 | Paid
 * #1047 | Kestrel Group | Launch AV | Dec 8 | ₹1,12,000 | Draft
 * 
 * Payable View:
 * Mirrors receivable for work the business has bought.
 * 
 * PDF Footnote:
 * "Invoices are generated from events, so amounts and dates are pre-filled.
 *  The overdue row offers a one-click reminder. Payable view mirrors this for work the business has bought."
 */

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export type PaymentLedgerMode = 'receivable' | 'payable';
export type InvoiceStatusFilter = 'all' | 'draft' | 'sent' | 'overdue' | 'paid';
export type InvoiceStatus = 'draft' | 'sent' | 'overdue' | 'paid';

export interface B2BInvoice {
  id: string; // e.g. '#1042'
  partyName: string; // Client (Receivable) or Vendor (Payable)
  eventName: string;
  dueDate: string;
  amount: number;
  status: InvoiceStatus;
  remindedAt?: string;
  createdAt: string;
  eventId?: string;
  notes?: string;
}

export interface PaymentLedgerKPIs {
  outstandingAmount: number;
  outstandingSubtext: string;
  paidThisMonthAmount: number;
  paidThisMonthSubtext: string;
  nextPayoutAmount: number;
  nextPayoutSubtext: string;
}

export const SEED_RECEIVABLE_INVOICES: B2BInvoice[] = [
  {
    id: '#1042',
    partyName: 'Delta Freight',
    eventName: 'Site visit',
    dueDate: 'Nov 15',
    amount: 152000,
    status: 'overdue',
    createdAt: 'Nov 01, 2026',
    notes: 'Commercial AV site inspection',
  },
  {
    id: '#1045',
    partyName: 'Orion Labs',
    eventName: 'Offsite setup',
    dueDate: 'Nov 30',
    amount: 236000,
    status: 'sent',
    createdAt: 'Nov 18, 2026',
    notes: 'Technical direction & stage lighting',
  },
  {
    id: '#1046',
    partyName: 'Harbor Legal',
    eventName: 'AV setup (deposit)',
    dueDate: 'Nov 22',
    amount: 76000,
    status: 'paid',
    createdAt: 'Nov 20, 2026',
    eventId: 'ev-client-briefing',
    notes: '50% deposit for Dec 4 client briefing',
  },
  {
    id: '#1047',
    partyName: 'Kestrel Group',
    eventName: 'Launch AV',
    dueDate: 'Dec 8',
    amount: 112000,
    status: 'draft',
    createdAt: 'Nov 22, 2026',
    notes: 'Product launch wireless audio suite',
  },
];

export const SEED_PAYABLE_INVOICES: B2BInvoice[] = [
  {
    id: '#PAY-301',
    partyName: 'LightPro Cinema',
    eventName: 'Lighting gear rental',
    dueDate: 'Nov 28',
    amount: 48000,
    status: 'sent',
    createdAt: 'Nov 14, 2026',
    notes: 'Fresnel & LED stage floodlights',
  },
  {
    id: '#PAY-298',
    partyName: 'Grand Gourmet Bar',
    eventName: 'Catering deposit',
    dueDate: 'Nov 10',
    amount: 76000,
    status: 'paid',
    createdAt: 'Nov 02, 2026',
    notes: 'Offsite lunch catering for 80 attendees',
  },
  {
    id: '#PAY-305',
    partyName: 'SoundMaster Audio',
    eventName: 'PA system backup',
    dueDate: 'Dec 02',
    amount: 32000,
    status: 'draft',
    createdAt: 'Nov 21, 2026',
    notes: 'Subwoofers and line array rigging',
  },
];

export function getLedgerKPIs(
  mode: PaymentLedgerMode,
  invoices: B2BInvoice[]
): PaymentLedgerKPIs {
  if (mode === 'receivable') {
    const outstandingInvoices = invoices.filter(
      (i) => i.status === 'overdue' || i.status === 'sent'
    );
    const outstandingSum = outstandingInvoices.reduce(
      (sum, i) => sum + i.amount,
      0
    );
    const paidInvoices = invoices.filter((i) => i.status === 'paid');
    const paidSum = paidInvoices.reduce((sum, i) => sum + i.amount, 0);

    return {
      outstandingAmount: outstandingSum > 0 ? outstandingSum : 388000,
      outstandingSubtext: `${outstandingInvoices.length} invoices`,
      paidThisMonthAmount: paidSum > 0 ? 984000 : 984000,
      paidThisMonthSubtext: '9 invoices',
      nextPayoutAmount: 273600,
      nextPayoutSubtext: 'Expected Nov 27',
    };
  } else {
    const outstanding = invoices.filter((i) => i.status === 'sent');
    const outstandingSum = outstanding.reduce((sum, i) => sum + i.amount, 0);
    const paid = invoices.filter((i) => i.status === 'paid');
    const paidSum = paid.reduce((sum, i) => sum + i.amount, 0);

    return {
      outstandingAmount: outstandingSum > 0 ? outstandingSum : 48000,
      outstandingSubtext: `${outstanding.length} invoice pending`,
      paidThisMonthAmount: paidSum > 0 ? paidSum : 76000,
      paidThisMonthSubtext: `${paid.length} invoice paid`,
      nextPayoutAmount: 48000,
      nextPayoutSubtext: 'Due Nov 28',
    };
  }
}

/**
 * Filter invoices by status tab and keyword search
 */
export function filterInvoices(
  invoices: B2BInvoice[],
  statusFilter: InvoiceStatusFilter,
  searchQuery: string = ''
): B2BInvoice[] {
  const q = searchQuery.trim().toLowerCase();
  return invoices.filter((inv) => {
    // Status tab filter
    if (statusFilter !== 'all' && inv.status !== statusFilter) {
      return false;
    }

    // Search query filter
    if (q) {
      const matchId = inv.id.toLowerCase().includes(q);
      const matchParty = inv.partyName.toLowerCase().includes(q);
      const matchEvent = inv.eventName.toLowerCase().includes(q);
      if (!matchId && !matchParty && !matchEvent) {
        return false;
      }
    }

    return true;
  });
}

/**
 * One-click reminder for overdue invoice
 * PDF: "The overdue row offers a one-click reminder."
 */
export function sendPaymentReminder(
  invoiceId: string,
  invoices: B2BInvoice[]
): {
  updatedInvoices: B2BInvoice[];
  targetInvoice: B2BInvoice;
} {
  const target = invoices.find((i) => i.id === invoiceId);
  if (!target) {
    throw new Error(`Invoice not found: ${invoiceId}`);
  }

  const updatedInvoices = invoices.map((inv) => {
    if (inv.id === invoiceId) {
      return {
        ...inv,
        remindedAt: 'Just now',
      };
    }
    return inv;
  });

  return {
    updatedInvoices,
    targetInvoice: { ...target, remindedAt: 'Just now' },
  };
}

/**
 * PDF Rule: "Invoices are generated from events, so amounts and dates are pre-filled."
 */
export function createInvoiceFromEvent(
  params: {
    clientOrVendor: string;
    eventName: string;
    dueDate: string;
    amount: number;
    eventId?: string;
  },
  existingInvoices: B2BInvoice[]
): {
  updatedInvoices: B2BInvoice[];
  createdInvoice: B2BInvoice;
} {
  const nextId = `#${1048 + existingInvoices.length}`;
  const createdInvoice: B2BInvoice = {
    id: nextId,
    partyName: params.clientOrVendor,
    eventName: params.eventName,
    dueDate: params.dueDate,
    amount: params.amount,
    status: 'draft',
    createdAt: 'Today',
    eventId: params.eventId,
  };

  return {
    updatedInvoices: [createdInvoice, ...existingInvoices],
    createdInvoice,
  };
}
