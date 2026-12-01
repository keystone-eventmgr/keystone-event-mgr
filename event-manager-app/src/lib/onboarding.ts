/**
 * Screen P10: Partner Onboarding - Business Logic & Data Models
 * Wireframe reference: Screen P10 (Page 12 of Brightbook wireframes)
 * "Setup takes about 5 minutes"
 * 5 Steps: 1. Account, 2. Business profile, 3. Services, 4. Team, 5. Payments
 */

export type OnboardingStepNumber = 1 | 2 | 3 | 4 | 5;

export interface AccountDetails {
  fullName: string;
  email: string;
  phone: string;
  jobTitle: string;
}

export interface BusinessProfile {
  businessName: string;
  industry: string;
  serviceArea: string;
  offerServices: boolean;
  postRequests: boolean;
  gstin: string;
  logoUrl?: string;
}

export interface InitialService {
  name: string;
  category: string;
  startingPrice: number;
  bookingMode: 'quote_first' | 'instant_book';
  leadTimeDays: number;
}

export interface TeamInvite {
  id: string;
  email: string;
  role: 'admin' | 'member' | 'finance' | 'operations';
}

export interface PaymentSetup {
  accountHolder: string;
  bankName: string;
  accountNumber: string;
  ifsc: string;
  payoutSchedule: string;
  marketplaceFeeRate: number; // e.g. 0.03 (3%)
}

export interface OnboardingState {
  currentStep: OnboardingStepNumber;
  account: AccountDetails;
  businessProfile: BusinessProfile;
  initialService: InitialService;
  teamInvites: TeamInvite[];
  paymentSetup: PaymentSetup;
  skippedSteps: number[];
  isCompleted: boolean;
}

export const INDUSTRY_OPTIONS = [
  'Event services',
  'AV & Technical Production',
  'Catering & Hospitality',
  'Venue & Logistics',
  'Photography & Media',
  'Entertainment & Artists',
] as const;

export const SERVICE_AREAS = [
  'Bengaluru',
  'Mumbai',
  'Delhi NCR',
  'Hyderabad',
  'Chennai',
  'Pune',
  'Kolkata',
] as const;

export const INITIAL_ONBOARDING_STATE: OnboardingState = {
  currentStep: 2, // Defaults to Step 2 as highlighted in PDF wireframe
  account: {
    fullName: 'Jane Doe',
    email: 'jane@northwindevents.in',
    phone: '+91 98765 43210',
    jobTitle: 'Managing Director',
  },
  businessProfile: {
    businessName: 'Northwind Events',
    industry: 'Event services',
    serviceArea: 'Bengaluru',
    offerServices: true,
    postRequests: true,
    gstin: '29ABCDE1234F1Z5',
    logoUrl: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=150',
  },
  initialService: {
    name: 'AV setup and technician',
    category: 'AV & Technical Production',
    startingPrice: 35000,
    bookingMode: 'quote_first',
    leadTimeDays: 3,
  },
  teamInvites: [
    { id: 'inv-1', email: 'rahul@northwindevents.in', role: 'operations' },
    { id: 'inv-2', email: 'priya@northwindevents.in', role: 'finance' },
  ],
  paymentSetup: {
    accountHolder: 'Northwind Events LLP',
    bankName: 'HDFC Bank',
    accountNumber: '50200012345678',
    ifsc: 'HDFC0001234',
    payoutSchedule: 'Weekly on Wednesdays',
    marketplaceFeeRate: 0.03,
  },
  skippedSteps: [],
  isCompleted: false,
};

/**
 * Validates 15-character Indian Goods and Services Tax Identification Number (GSTIN)
 * Format: 2 digits state code + 10 chars PAN + 1 entity num + 'Z' + 1 checksum char
 * Optional during onboarding.
 */
export function validateGSTIN(gstin: string): boolean {
  if (!gstin || gstin.trim() === '') return true; // Optional during onboarding
  const clean = gstin.trim().toUpperCase();
  const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  return gstinRegex.test(clean);
}

/**
 * Validates 11-character Indian Financial System Code (IFSC)
 * Format: 4 alphabetic characters + '0' + 6 alphanumeric characters
 * Optional if step is skipped.
 */
export function validateIFSC(ifsc: string): boolean {
  if (!ifsc || ifsc.trim() === '') return true; // Optional if skipped
  const clean = ifsc.trim().toUpperCase();
  const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
  return ifscRegex.test(clean);
}

/**
 * Validates standard email address
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

/**
 * Validates 10-digit Indian phone number (with optional +91 prefix)
 */
export function validatePhone(phone: string): boolean {
  const clean = phone.replace(/[\s\-\(\)]/g, '');
  const phoneRegex = /^(\+91|91|0)?[6-9]\d{9}$/;
  return phoneRegex.test(clean);
}

/**
 * PDF Rule: "Choosing 'Offer services', 'Post requests', or both decides which sections appear first,
 * and the Provide / Request toggle appears only if both are chosen."
 */
export function shouldShowProvideRequestToggle(offerServices: boolean, postRequests: boolean): boolean {
  return offerServices && postRequests;
}

/**
 * Determines landing dashboard mode based on onboarding intent
 */
export function getDefaultLandingMode(offerServices: boolean, postRequests: boolean): 'provide' | 'request' {
  if (postRequests && !offerServices) {
    return 'request';
  }
  return 'provide'; // Default if offerServices is true or both are true
}

/**
 * PDF Rule: "Steps 3 to 5 can each be skipped and finished later from the dashboard."
 * Steps 1 and 2 are mandatory.
 */
export function canSkipStep(stepNumber: OnboardingStepNumber): boolean {
  return stepNumber >= 3 && stepNumber <= 5;
}

/**
 * Validate Step 1 (Account)
 */
export function validateStep1(account: AccountDetails): { isValid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (!account.fullName.trim()) errors.fullName = 'Full name is required';
  if (!validateEmail(account.email)) errors.email = 'Valid work email is required';
  if (!validatePhone(account.phone)) errors.phone = 'Valid 10-digit mobile number is required';
  return { isValid: Object.keys(errors).length === 0, errors };
}

/**
 * Validate Step 2 (Business profile)
 */
export function validateStep2(profile: BusinessProfile): { isValid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (!profile.businessName.trim()) errors.businessName = 'Business name is required';
  if (!profile.industry.trim()) errors.industry = 'Industry selection is required';
  if (!profile.serviceArea.trim()) errors.serviceArea = 'Service area is required';
  if (!profile.offerServices && !profile.postRequests) {
    errors.usageIntent = 'Select at least one option: Offer services or Post requests';
  }
  if (profile.gstin && !validateGSTIN(profile.gstin)) {
    errors.gstin = 'Invalid GSTIN format (e.g. 29ABCDE1234F1Z5)';
  }
  return { isValid: Object.keys(errors).length === 0, errors };
}

/**
 * Validate Step 3 (Services)
 */
export function validateStep3(service: InitialService): { isValid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (!service.name.trim()) errors.name = 'Service name is required';
  if (service.startingPrice <= 0) errors.startingPrice = 'Starting price must be greater than ₹0';
  if (service.leadTimeDays < 1) errors.leadTimeDays = 'Lead time must be at least 1 day';
  return { isValid: Object.keys(errors).length === 0, errors };
}

/**
 * Validate Step 5 (Payments)
 */
export function validateStep5(payment: PaymentSetup): { isValid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (!payment.accountHolder.trim()) errors.accountHolder = 'Account holder name is required';
  if (!payment.accountNumber.trim() || payment.accountNumber.length < 8) {
    errors.accountNumber = 'Valid bank account number is required';
  }
  if (!validateIFSC(payment.ifsc) || !payment.ifsc.trim()) {
    errors.ifsc = 'Valid 11-character IFSC code is required (e.g. HDFC0001234)';
  }
  return { isValid: Object.keys(errors).length === 0, errors };
}
